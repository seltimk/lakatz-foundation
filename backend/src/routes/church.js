import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { success } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
export const churchRouter = Router();
churchRouter.use(requireAuth);
const allowedChurchRoles = new Set(["CHURCH_OWNER", "CHURCH_ADMIN", "CHURCH_EDITOR", "CHURCH_CONTENT_MANAGER", "SUPER_ADMIN", "PLATFORM_ADMIN"]);
async function requireChurchAccess(userId, churchId) {
    const membership = await prisma.churchMember.findUnique({ where: { churchId_userId: { churchId, userId } } });
    if (!membership)
        throw new HttpError(403, "You are not authorised to manage this church");
    if (!allowedChurchRoles.has(membership.role))
        throw new HttpError(403, "Your church role does not permit this action");
    return membership;
}
churchRouter.post("/applications", async (req, res, next) => {
    try {
        const input = z.object({
            name: z.string().trim().min(2).max(150),
            officialEmail: z.string().email(),
            phone: z.string().trim().min(5).max(30).optional(),
            country: z.string().trim().min(2).max(100),
            location: z.string().trim().max(150).optional(),
            website: z.string().url().optional().or(z.literal("")),
            logoUrl: z.string().url().optional(),
            description: z.string().trim().max(3000).optional(),
            leaderName: z.string().trim().max(150).optional(),
            socialLinks: z.record(z.string(), z.string()).optional()
        }).parse(req.body);
        const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        const church = await prisma.$transaction(async (tx) => {
            const existing = await tx.church.findUnique({ where: { slug } });
            if (existing)
                throw new HttpError(409, "A church with this name is already registered");
            const created = await tx.church.create({
                data: {
                    ...input,
                    slug,
                    status: "PENDING",
                    members: { create: { userId: req.user.id, role: "CHURCH_OWNER" } }
                }
            });
            await tx.auditLog.create({
                data: { administratorId: req.user.id, action: "CHURCH_APPLICATION_CREATED", resourceType: "Church", resourceId: created.id, next: created }
            });
            return created;
        });
        success(res, church, 201);
    }
    catch (error) {
        next(error);
    }
});
churchRouter.get("/mine", async (req, res, next) => {
    try {
        const churches = await prisma.church.findMany({
            where: { deletedAt: null, members: { some: { userId: req.user.id } } },
            include: { members: { where: { userId: req.user.id } }, _count: { select: { sermons: true, songs: true, reels: true, books: true } } }
        });
        success(res, churches);
    }
    catch (error) {
        next(error);
    }
});
churchRouter.post("/:churchId/sermons", async (req, res, next) => {
    try {
        await requireChurchAccess(req.user.id, req.params.churchId);
        const input = z.object({
            title: z.string().trim().min(2).max(200),
            description: z.string().trim().max(5000).optional(),
            coverUrl: z.string().url().optional(),
            audioUrl: z.string().url().optional(),
            videoUrl: z.string().url().optional(),
            duration: z.number().int().positive().optional(),
            language: z.string().trim().default("English"),
            preachedAt: z.coerce.date().optional(),
            bibleRefs: z.array(z.string()).default([]),
            status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "UNPUBLISHED"]).default("DRAFT")
        }).parse(req.body);
        const slug = input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        const sermon = await prisma.sermon.create({
            data: { ...input, slug, churchId: req.params.churchId, publishedAt: input.status === "PUBLISHED" ? new Date() : null }
        });
        await prisma.auditLog.create({
            data: { administratorId: req.user.id, action: "SERMON_CREATED", resourceType: "Sermon", resourceId: sermon.id, next: sermon }
        });
        success(res, sermon, 201);
    }
    catch (error) {
        next(error);
    }
});
churchRouter.patch("/:churchId/sermons/:sermonId", async (req, res, next) => {
    try {
        await requireChurchAccess(req.user.id, req.params.churchId);
        const sermon = await prisma.sermon.findFirst({ where: { id: req.params.sermonId, churchId: req.params.churchId, deletedAt: null } });
        if (!sermon)
            throw new HttpError(404, "Sermon not found");
        const input = z.object({
            title: z.string().trim().min(2).max(200).optional(),
            description: z.string().trim().max(5000).nullable().optional(),
            coverUrl: z.string().url().nullable().optional(),
            audioUrl: z.string().url().nullable().optional(),
            videoUrl: z.string().url().nullable().optional(),
            status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "UNPUBLISHED"]).optional()
        }).parse(req.body);
        const updated = await prisma.sermon.update({ where: { id: sermon.id }, data: input });
        await prisma.reversibleAction.create({
            data: {
                administratorId: req.user.id,
                actionType: "EDIT_SERMON",
                resourceType: "Sermon",
                resourceId: sermon.id,
                previousState: sermon,
                newState: updated
            }
        });
        await prisma.auditLog.create({ data: { administratorId: req.user.id, action: "SERMON_UPDATED", resourceType: "Sermon", resourceId: sermon.id, previous: sermon, next: updated } });
        success(res, updated);
    }
    catch (error) {
        next(error);
    }
});
churchRouter.delete("/:churchId/sermons/:sermonId", async (req, res, next) => {
    try {
        await requireChurchAccess(req.user.id, req.params.churchId);
        const sermon = await prisma.sermon.findFirst({ where: { id: req.params.sermonId, churchId: req.params.churchId, deletedAt: null } });
        if (!sermon)
            throw new HttpError(404, "Sermon not found");
        const deleted = await prisma.sermon.update({ where: { id: sermon.id }, data: { deletedAt: new Date() } });
        await prisma.reversibleAction.create({
            data: { administratorId: req.user.id, actionType: "SOFT_DELETE_SERMON", resourceType: "Sermon", resourceId: sermon.id, previousState: sermon, newState: deleted }
        });
        await prisma.auditLog.create({ data: { administratorId: req.user.id, action: "SERMON_SOFT_DELETED", resourceType: "Sermon", resourceId: sermon.id, previous: sermon, next: deleted } });
        success(res, { deleted: true });
    }
    catch (error) {
        next(error);
    }
});
