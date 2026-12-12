import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { paginated, success } from "../lib/http.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("PLATFORM_ADMIN", "SUPER_ADMIN"));

adminRouter.get("/overview", async (_req, res, next) => {
  try {
    const [
      users, activeUsers, suspendedUsers, churches, pendingChurches, verifiedChurches,
      sermons, songs, albums, reels, books, downloads
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.user.count({ where: { deletedAt: null, suspended: false } }),
      prisma.user.count({ where: { suspended: true } }),
      prisma.church.count({ where: { deletedAt: null } }),
      prisma.church.count({ where: { status: "PENDING", deletedAt: null } }),
      prisma.church.count({ where: { status: "VERIFIED", deletedAt: null } }),
      prisma.sermon.count({ where: { deletedAt: null } }),
      prisma.song.count({ where: { deletedAt: null } }),
      prisma.album.count({ where: { deletedAt: null } }),
      prisma.reel.count({ where: { deletedAt: null } }),
      prisma.book.count({ where: { deletedAt: null } }),
      prisma.download.count()
    ]);
    success(res, { users, activeUsers, suspendedUsers, churches, pendingChurches, verifiedChurches, sermons, songs, albums, reels, books, downloads });
  } catch (error) { next(error); }
});

adminRouter.get("/churches", async (req, res, next) => {
  try {
    const input = z.object({ q: z.string().optional(), status: z.enum(["PENDING", "VERIFIED", "SUSPENDED", "REJECTED"]).optional(), page: z.coerce.number().positive().default(1), pageSize: z.coerce.number().positive().max(100).default(20) }).parse(req.query);
    const where = {
      deletedAt: null,
      ...(input.status ? { status: input.status } : {}),
      ...(input.q ? { name: { contains: input.q, mode: "insensitive" as const } } : {})
    };
    const [items, total] = await Promise.all([
      prisma.church.findMany({ where, include: { _count: { select: { members: true, sermons: true, songs: true, reels: true, books: true } } }, orderBy: { createdAt: "desc" }, skip: (input.page - 1) * input.pageSize, take: input.pageSize }),
      prisma.church.count({ where })
    ]);
    paginated(res, items, input.page, input.pageSize, total);
  } catch (error) { next(error); }
});

adminRouter.post("/churches/:churchId/status", async (req, res, next) => {
  try {
    const input = z.object({ status: z.enum(["VERIFIED", "SUSPENDED", "REJECTED"]), reason: z.string().trim().min(3).max(2000) }).parse(req.body);
    const church = await prisma.church.findFirst({ where: { id: req.params.churchId, deletedAt: null } });
    if (!church) throw new HttpError(404, "Church not found");
    const updated = await prisma.church.update({ where: { id: church.id }, data: { status: input.status } });
    await prisma.$transaction([
      prisma.reversibleAction.create({ data: { administratorId: req.user!.id, actionType: "CHURCH_STATUS", resourceType: "Church", resourceId: church.id, previousState: church as object, newState: updated as object } }),
      prisma.auditLog.create({ data: { administratorId: req.user!.id, action: `CHURCH_${input.status}`, resourceType: "Church", resourceId: church.id, previous: church as object, next: updated as object, reason: input.reason } })
    ]);
    success(res, updated);
  } catch (error) { next(error); }
});

adminRouter.post("/churches/:churchId/restore", async (req, res, next) => {
  try {
    const church = await prisma.church.findUnique({ where: { id: req.params.churchId } });
    if (!church) throw new HttpError(404, "Church not found");
    const restored = await prisma.church.update({ where: { id: church.id }, data: { deletedAt: null } });
    await prisma.auditLog.create({ data: { administratorId: req.user!.id, action: "CHURCH_RESTORED", resourceType: "Church", resourceId: church.id, previous: church as object, next: restored as object } });
    success(res, restored);
  } catch (error) { next(error); }
});

adminRouter.get("/users", async (req, res, next) => {
  try {
    const input = z.object({ q: z.string().optional(), page: z.coerce.number().positive().default(1), pageSize: z.coerce.number().positive().max(100).default(20) }).parse(req.query);
    const where = {
      deletedAt: null,
      ...(input.q ? { OR: [{ name: { contains: input.q, mode: "insensitive" as const } }, { email: { contains: input.q, mode: "insensitive" as const } }, { username: { contains: input.q, mode: "insensitive" as const } }] } : {})
    };
    const [items, total] = await Promise.all([
      prisma.user.findMany({ where, select: { id: true, name: true, email: true, username: true, role: true, suspended: true, createdAt: true }, orderBy: { createdAt: "desc" }, skip: (input.page - 1) * input.pageSize, take: input.pageSize }),
      prisma.user.count({ where })
    ]);
    paginated(res, items, input.page, input.pageSize, total);
  } catch (error) { next(error); }
});

adminRouter.post("/users/:userId/suspension", async (req, res, next) => {
  try {
    const input = z.object({ suspended: z.boolean(), reason: z.string().trim().min(3).max(2000) }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.params.userId } });
    if (!user) throw new HttpError(404, "User not found");
    if (user.role === "SUPER_ADMIN") throw new HttpError(403, "Super administrators cannot be suspended by this endpoint");
    const updated = await prisma.user.update({ where: { id: user.id }, data: { suspended: input.suspended } });
    await prisma.$transaction([
      prisma.reversibleAction.create({ data: { administratorId: req.user!.id, actionType: "USER_SUSPENSION", resourceType: "User", resourceId: user.id, previousState: { suspended: user.suspended }, newState: { suspended: updated.suspended } } }),
      prisma.auditLog.create({ data: { administratorId: req.user!.id, action: input.suspended ? "USER_SUSPENDED" : "USER_RESTORED", resourceType: "User", resourceId: user.id, previous: { suspended: user.suspended }, next: { suspended: updated.suspended }, reason: input.reason } })
    ]);
    success(res, { id: updated.id, suspended: updated.suspended });
  } catch (error) { next(error); }
});

adminRouter.get("/reports", async (req, res, next) => {
  try {
    const input = z.object({ status: z.string().optional(), page: z.coerce.number().positive().default(1), pageSize: z.coerce.number().positive().max(100).default(20) }).parse(req.query);
    const where = input.status ? { status: input.status } : {};
    const [items, total] = await Promise.all([
      prisma.report.findMany({ where, include: { reporter: { select: { id: true, name: true, username: true } } }, orderBy: { createdAt: "desc" }, skip: (input.page - 1) * input.pageSize, take: input.pageSize }),
      prisma.report.count({ where })
    ]);
    paginated(res, items, input.page, input.pageSize, total);
  } catch (error) { next(error); }
});

adminRouter.patch("/reports/:reportId", async (req, res, next) => {
  try {
    const input = z.object({ status: z.enum(["OPEN", "IN_REVIEW", "RESOLVED", "DISMISSED"]), reason: z.string().trim().min(3).max(2000).optional() }).parse(req.body);
    const report = await prisma.report.findUnique({ where: { id: req.params.reportId } });
    if (!report) throw new HttpError(404, "Report not found");
    const updated = await prisma.report.update({ where: { id: report.id }, data: { status: input.status } });
    await prisma.auditLog.create({ data: { administratorId: req.user!.id, action: "REPORT_UPDATED", resourceType: "Report", resourceId: report.id, previous: { status: report.status }, next: { status: updated.status }, reason: input.reason } });
    success(res, updated);
  } catch (error) { next(error); }
});

adminRouter.post("/content/:resourceType/:resourceId/suspend", async (req, res, next) => {
  try {
    const input = z.object({ reason: z.string().trim().min(3).max(2000) }).parse(req.body);
    const resourceType = req.params.resourceType;
    const resourceId = req.params.resourceId;
    if (!["sermon", "song", "reel", "book", "album"].includes(resourceType)) throw new HttpError(400, "Unsupported resource type");
    const model = resourceType === "sermon" ? prisma.sermon : resourceType === "song" ? prisma.song : resourceType === "reel" ? prisma.reel : resourceType === "book" ? prisma.book : prisma.album;
    const record = await (model as typeof prisma.sermon).findUnique({ where: { id: resourceId } });
    if (!record) throw new HttpError(404, "Content not found");
    const updated = await (model as typeof prisma.sermon).update({ where: { id: resourceId }, data: { status: "SUSPENDED" } });
    await prisma.$transaction([
      prisma.reversibleAction.create({ data: { administratorId: req.user!.id, actionType: "SUSPEND_CONTENT", resourceType: resourceType, resourceId, previousState: record as object, newState: updated as object } }),
      prisma.auditLog.create({ data: { administratorId: req.user!.id, action: "CONTENT_SUSPENDED", resourceType: resourceType, resourceId, previous: record as object, next: updated as object, reason: input.reason } })
    ]);
    success(res, updated);
  } catch (error) { next(error); }
});

adminRouter.get("/actions", async (req, res, next) => {
  try {
    const input = z.object({ page: z.coerce.number().positive().default(1), pageSize: z.coerce.number().positive().max(100).default(20) }).parse(req.query);
    const [items, total] = await Promise.all([
      prisma.reversibleAction.findMany({ include: { administrator: { select: { id: true, name: true, username: true } } }, orderBy: { createdAt: "desc" }, skip: (input.page - 1) * input.pageSize, take: input.pageSize }),
      prisma.reversibleAction.count()
    ]);
    paginated(res, items, input.page, input.pageSize, total);
  } catch (error) { next(error); }
});

adminRouter.post("/actions/:actionId/undo", async (req, res, next) => {
  try {
    const action = await prisma.reversibleAction.findUnique({ where: { id: req.params.actionId } });
    if (!action) throw new HttpError(404, "Action not found");
    if (!action.canUndo || action.reversedAt) throw new HttpError(409, "This action cannot be undone");
    const previous = action.previousState as Record<string, unknown>;
    if (action.resourceType === "Sermon") {
      await prisma.sermon.update({ where: { id: action.resourceId }, data: previous as never });
    } else if (action.resourceType === "User") {
      await prisma.user.update({ where: { id: action.resourceId }, data: { suspended: Boolean((previous as { suspended: boolean }).suspended) } });
    } else if (action.resourceType === "Church") {
      await prisma.church.update({ where: { id: action.resourceId }, data: previous as never });
    } else {
      throw new HttpError(409, "This action type is not yet reversible");
    }
    await prisma.reversibleAction.update({ where: { id: action.id }, data: { reversedAt: new Date() } });
    await prisma.auditLog.create({ data: { administratorId: req.user!.id, action: "REVERSIBLE_ACTION_UNDONE", resourceType: action.resourceType, resourceId: action.resourceId, previous: action.newState as object, next: action.previousState as object } });
    success(res, { undone: true });
  } catch (error) { next(error); }
});

adminRouter.get("/audit", async (req, res, next) => {
  try {
    const input = z.object({ page: z.coerce.number().positive().default(1), pageSize: z.coerce.number().positive().max(100).default(20) }).parse(req.query);
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({ include: { administrator: { select: { id: true, name: true, username: true } } }, orderBy: { createdAt: "desc" }, skip: (input.page - 1) * input.pageSize, take: input.pageSize }),
      prisma.auditLog.count()
    ]);
    paginated(res, items, input.page, input.pageSize, total);
  } catch (error) { next(error); }
});
