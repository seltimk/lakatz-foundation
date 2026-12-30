import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { paginated, success } from "../lib/http.js";
export const catalogRouter = Router();
catalogRouter.get("/sermons", async (req, res, next) => {
    try {
        const query = z.object({
            page: z.coerce.number().int().positive().default(1),
            pageSize: z.coerce.number().int().positive().max(100).default(20),
            q: z.string().optional(),
            preacherId: z.string().optional(),
            churchId: z.string().optional(),
            category: z.string().optional(),
            from: z.coerce.date().optional(),
            to: z.coerce.date().optional()
        }).parse(req.query);
        const where = {
            status: "PUBLISHED",
            deletedAt: null,
            ...(query.q ? { OR: [{ title: { contains: query.q, mode: "insensitive" } }, { description: { contains: query.q, mode: "insensitive" } }] } : {}),
            ...(query.preacherId ? { preacherId: query.preacherId } : {}),
            ...(query.churchId ? { churchId: query.churchId } : {}),
            ...(query.category ? { categories: { some: { category: { slug: query.category } } } } : {}),
            ...(query.from || query.to ? { preachedAt: { ...(query.from ? { gte: query.from } : {}), ...(query.to ? { lte: query.to } : {}) } } : {})
        };
        const [items, total] = await Promise.all([
            prisma.sermon.findMany({
                where,
                include: { preacher: true, church: true, categories: { include: { category: true } } },
                orderBy: [{ publishedAt: "desc" }],
                skip: (query.page - 1) * query.pageSize,
                take: query.pageSize
            }),
            prisma.sermon.count({ where })
        ]);
        paginated(res, items, query.page, query.pageSize, total);
    }
    catch (error) {
        next(error);
    }
});
catalogRouter.get("/songs", async (_req, res, next) => {
    try {
        const items = await prisma.song.findMany({
            where: { status: "PUBLISHED", deletedAt: null },
            include: { artist: true, album: true },
            take: 50
        });
        success(res, items);
    }
    catch (error) {
        next(error);
    }
});
catalogRouter.get("/books", async (_req, res, next) => {
    try {
        const items = await prisma.book.findMany({
            where: { status: "PUBLISHED", deletedAt: null },
            include: { categories: { include: { category: true } } }
        });
        success(res, items);
    }
    catch (error) {
        next(error);
    }
});
catalogRouter.get("/reels", async (_req, res, next) => {
    try {
        const items = await prisma.reel.findMany({
            where: { status: "PUBLISHED", deletedAt: null },
            include: { creator: { select: { id: true, name: true, username: true, avatarUrl: true } }, church: true },
            take: 50
        });
        success(res, items);
    }
    catch (error) {
        next(error);
    }
});
catalogRouter.get("/search", async (req, res, next) => {
    try {
        const { q } = z.object({ q: z.string().trim().min(1).max(100) }).parse(req.query);
        const [sermons, songs, books, artists, churches] = await Promise.all([
            prisma.sermon.findMany({ where: { status: "PUBLISHED", deletedAt: null, title: { contains: q, mode: "insensitive" } }, take: 10 }),
            prisma.song.findMany({ where: { status: "PUBLISHED", deletedAt: null, title: { contains: q, mode: "insensitive" } }, take: 10 }),
            prisma.book.findMany({ where: { status: "PUBLISHED", deletedAt: null, title: { contains: q, mode: "insensitive" } }, take: 10 }),
            prisma.artist.findMany({ where: { deletedAt: null, name: { contains: q, mode: "insensitive" } }, take: 10 }),
            prisma.church.findMany({ where: { deletedAt: null, name: { contains: q, mode: "insensitive" } }, take: 10 })
        ]);
        success(res, { sermons, songs, books, artists, churches });
    }
    catch (error) {
        next(error);
    }
});
