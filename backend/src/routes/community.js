import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { paginated, success } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
export const communityRouter = Router();
communityRouter.use(requireAuth);
async function getReactionSummary(resourceType, resourceId, userId) {
    const [counts, current] = await Promise.all([
        prisma.like.groupBy({
            by: ["reaction"],
            where: { resourceType, resourceId },
            _count: { _all: true }
        }),
        prisma.like.findUnique({
            where: { userId_resourceType_resourceId: { userId, resourceType, resourceId } },
            select: { reaction: true }
        })
    ]);
    return {
        likes: counts.find(item => item.reaction === "like")?._count._all ?? 0,
        dislikes: counts.find(item => item.reaction === "dislike")?._count._all ?? 0,
        myReaction: current?.reaction === "like" || current?.reaction === "dislike" ? current.reaction : null
    };
}
communityRouter.post("/follow", async (req, res, next) => {
    try {
        const input = z.object({ resourceType: z.enum(["church", "preacher", "artist", "creator"]), resourceId: z.string().min(1) }).parse(req.body);
        const item = await prisma.follow.upsert({
            where: { followerId_resourceType_resourceId: { followerId: req.user.id, resourceType: input.resourceType, resourceId: input.resourceId } },
            update: {},
            create: { followerId: req.user.id, ...input }
        });
        success(res, item, 201);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.delete("/follow", async (req, res, next) => {
    try {
        const input = z.object({ resourceType: z.string(), resourceId: z.string() }).parse(req.body);
        await prisma.follow.deleteMany({ where: { followerId: req.user.id, ...input } });
        success(res, { followed: false });
    }
    catch (error) {
        next(error);
    }
});
communityRouter.post("/like", async (req, res, next) => {
    try {
        const input = z.object({ resourceType: z.enum(["song", "sermon", "reel", "book", "album"]), resourceId: z.string().min(1) }).parse(req.body);
        const existing = await prisma.like.findUnique({
            where: { userId_resourceType_resourceId: { userId: req.user.id, ...input } }
        });
        if (existing?.reaction === "like") {
            await prisma.like.delete({ where: { id: existing.id } });
            success(res, { liked: false });
            return;
        }
        const item = await prisma.like.upsert({
            where: { userId_resourceType_resourceId: { userId: req.user.id, ...input } },
            update: { reaction: "like" },
            create: { userId: req.user.id, ...input }
        });
        success(res, { liked: true, item }, 201);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.get("/reactions", async (req, res, next) => {
    try {
        const input = z.object({
            resourceType: z.enum(["song", "reel", "book", "comment"]),
            resourceId: z.string().optional(),
            resourceIds: z.string().optional()
        }).parse(req.query);
        const resourceIds = [...new Set(input.resourceIds?.split(",").filter(Boolean) ?? (input.resourceId ? [input.resourceId] : []))];
        if (!resourceIds.length || resourceIds.length > 100)
            throw new HttpError(400, "Provide between 1 and 100 resource IDs");
        const rows = await prisma.like.findMany({
            where: { resourceType: input.resourceType, resourceId: { in: resourceIds } },
            select: { resourceId: true, userId: true, reaction: true }
        });
        const summaries = Object.fromEntries(resourceIds.map(resourceId => {
            const reactions = rows.filter(item => item.resourceId === resourceId);
            const current = reactions.find(item => item.userId === req.user.id)?.reaction;
            return [resourceId, {
                    likes: reactions.filter(item => item.reaction === "like").length,
                    dislikes: reactions.filter(item => item.reaction === "dislike").length,
                    myReaction: current === "like" || current === "dislike" ? current : null
                }];
        }));
        success(res, summaries);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.post("/reactions", async (req, res, next) => {
    try {
        const input = z.object({
            resourceType: z.enum(["song", "reel", "book", "comment"]),
            resourceId: z.string().min(1),
            reaction: z.enum(["like", "dislike"]).nullable()
        }).parse(req.body);
        if (input.resourceType === "comment") {
            const comment = await prisma.comment.findFirst({ where: { id: input.resourceId, deletedAt: null } });
            if (!comment)
                throw new HttpError(404, "Comment not found");
        }
        const where = { userId_resourceType_resourceId: { userId: req.user.id, resourceType: input.resourceType, resourceId: input.resourceId } };
        if (input.reaction === null) {
            await prisma.like.deleteMany({ where: where.userId_resourceType_resourceId });
        }
        else {
            await prisma.like.upsert({
                where,
                update: { reaction: input.reaction },
                create: { userId: req.user.id, resourceType: input.resourceType, resourceId: input.resourceId, reaction: input.reaction }
            });
        }
        success(res, await getReactionSummary(input.resourceType, input.resourceId, req.user.id));
    }
    catch (error) {
        next(error);
    }
});
communityRouter.post("/comments", async (req, res, next) => {
    try {
        const input = z.object({
            body: z.string().trim().min(1).max(2000),
            resourceType: z.enum(["song", "sermon", "reel", "book"]),
            resourceId: z.string().min(1),
            parentId: z.string().optional()
        }).parse(req.body);
        if (input.parentId) {
            const parent = await prisma.comment.findUnique({ where: { id: input.parentId } });
            if (!parent || parent.deletedAt)
                throw new HttpError(404, "Parent comment not found");
            if (parent.resourceType !== input.resourceType || parent.resourceId !== input.resourceId || parent.parentId) {
                throw new HttpError(400, "Replies must belong to a top-level comment on the same resource");
            }
        }
        const comment = await prisma.comment.create({
            data: { ...input, authorId: req.user.id },
            include: { author: { select: { id: true, name: true, username: true, avatarUrl: true } } }
        });
        success(res, comment, 201);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.get("/comments", async (req, res, next) => {
    try {
        const input = z.object({
            resourceType: z.string(),
            resourceId: z.string(),
            page: z.coerce.number().int().positive().default(1),
            pageSize: z.coerce.number().int().positive().max(100).default(20)
        }).parse(req.query);
        const where = { resourceType: input.resourceType, resourceId: input.resourceId, parentId: null, deletedAt: null };
        const [items, total] = await Promise.all([
            prisma.comment.findMany({
                where,
                include: { author: { select: { id: true, name: true, username: true, avatarUrl: true } }, replies: { where: { deletedAt: null }, include: { author: { select: { id: true, name: true, username: true } } }, orderBy: { createdAt: "asc" } } },
                orderBy: { createdAt: "desc" },
                skip: (input.page - 1) * input.pageSize,
                take: input.pageSize
            }),
            prisma.comment.count({ where })
        ]);
        const commentIds = items.flatMap(comment => [comment.id, ...comment.replies.map(reply => reply.id)]);
        const commentReactions = commentIds.length
            ? await prisma.like.findMany({
                where: { resourceType: "comment", resourceId: { in: commentIds } },
                select: { resourceId: true, userId: true, reaction: true }
            })
            : [];
        const withReactions = (comment) => {
            const reactions = commentReactions.filter(item => item.resourceId === comment.id);
            const current = reactions.find(item => item.userId === req.user.id)?.reaction;
            return {
                ...comment,
                likes: reactions.filter(item => item.reaction === "like").length,
                dislikes: reactions.filter(item => item.reaction === "dislike").length,
                myReaction: current === "like" || current === "dislike" ? current : null
            };
        };
        paginated(res, items.map(comment => ({ ...withReactions(comment), replies: comment.replies.map(withReactions) })), input.page, input.pageSize, total);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.post("/save", async (req, res, next) => {
    try {
        const input = z.object({ resourceType: z.enum(["song", "sermon", "reel", "book", "album", "playlist"]), resourceId: z.string().min(1) }).parse(req.body);
        const saved = await prisma.savedContent.upsert({
            where: { userId_resourceType_resourceId: { userId: req.user.id, ...input } },
            update: {},
            create: { userId: req.user.id, ...input }
        });
        success(res, saved, 201);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.post("/reports", async (req, res, next) => {
    try {
        const input = z.object({ resourceType: z.string().min(1), resourceId: z.string().min(1), reason: z.string().trim().min(10).max(2000) }).parse(req.body);
        const report = await prisma.report.create({ data: { reporterId: req.user.id, ...input } });
        success(res, report, 201);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.get("/notifications", async (req, res, next) => {
    try {
        const input = z.object({ page: z.coerce.number().int().positive().default(1), pageSize: z.coerce.number().int().positive().max(100).default(20) }).parse(req.query);
        const where = { userId: req.user.id };
        const [items, total] = await Promise.all([
            prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (input.page - 1) * input.pageSize, take: input.pageSize }),
            prisma.notification.count({ where })
        ]);
        paginated(res, items, input.page, input.pageSize, total);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.post("/notifications/read", async (req, res, next) => {
    try {
        await prisma.notification.updateMany({ where: { userId: req.user.id, readAt: null }, data: { readAt: new Date() } });
        success(res, { read: true });
    }
    catch (error) {
        next(error);
    }
});
communityRouter.post("/downloads", async (req, res, next) => {
    try {
        const input = z.object({
            resourceType: z.enum(["song", "sermon", "book"]),
            resourceId: z.string().min(1)
        }).parse(req.body);
        const record = await prisma.download.create({
            data: {
                userId: req.user.id,
                resourceType: input.resourceType,
                resourceId: input.resourceId,
                ...(input.resourceType === "song" ? { songId: input.resourceId } : {}),
                ...(input.resourceType === "sermon" ? { sermonId: input.resourceId } : {}),
                ...(input.resourceType === "book" ? { bookId: input.resourceId } : {})
            }
        });
        success(res, record, 201);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.post("/history", async (req, res, next) => {
    try {
        const input = z.object({
            resourceType: z.enum(["song", "sermon", "reel"]),
            resourceId: z.string().min(1),
            progress: z.number().int().nonnegative().default(0),
            duration: z.number().int().nonnegative().default(0)
        }).parse(req.body);
        if (input.resourceType === "reel") {
            const reel = await prisma.viewingHistory.findFirst({ where: { userId: req.user.id, reelId: input.resourceId } });
            const item = reel
                ? await prisma.viewingHistory.update({ where: { id: reel.id }, data: { progress: input.progress } })
                : await prisma.viewingHistory.create({ data: { userId: req.user.id, reelId: input.resourceId, progress: input.progress } });
            success(res, item);
            return;
        }
        const where = input.resourceType === "song" ? { userId: req.user.id, songId: input.resourceId } : { userId: req.user.id, sermonId: input.resourceId };
        const existing = await prisma.listeningHistory.findFirst({ where });
        const item = existing
            ? await prisma.listeningHistory.update({ where: { id: existing.id }, data: { progress: input.progress, duration: input.duration } })
            : await prisma.listeningHistory.create({
                data: { userId: req.user.id, progress: input.progress, duration: input.duration, ...(input.resourceType === "song" ? { songId: input.resourceId } : { sermonId: input.resourceId }) }
            });
        success(res, item);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.get("/library", async (_req, res, next) => {
    try {
        const userId = _req.user.id;
        const [saved, playlists, downloads, listening, viewing, follows] = await Promise.all([
            prisma.savedContent.findMany({ where: { userId } }),
            prisma.playlist.findMany({ where: { ownerId: userId, deletedAt: null }, include: { tracks: { include: { song: true } }, _count: { select: { tracks: true } } } }),
            prisma.download.findMany({ where: { userId }, include: { song: true, sermon: true, book: true }, orderBy: { createdAt: "desc" } }),
            prisma.listeningHistory.findMany({ where: { userId }, include: { song: true, sermon: true }, orderBy: { updatedAt: "desc" }, take: 30 }),
            prisma.viewingHistory.findMany({ where: { userId }, include: { reel: true }, orderBy: { updatedAt: "desc" }, take: 30 }),
            prisma.follow.findMany({ where: { followerId: userId } })
        ]);
        success(res, { saved, playlists, downloads, listening, viewing, follows });
    }
    catch (error) {
        next(error);
    }
});
communityRouter.post("/playlists", async (req, res, next) => {
    try {
        const input = z.object({ name: z.string().trim().min(1).max(100), description: z.string().trim().max(2000).optional(), isPublic: z.boolean().default(false), coverUrl: z.string().url().optional() }).parse(req.body);
        const playlist = await prisma.playlist.create({ data: { ...input, ownerId: req.user.id } });
        success(res, playlist, 201);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.patch("/playlists/:playlistId", async (req, res, next) => {
    try {
        const input = z.object({ name: z.string().trim().min(1).max(100).optional(), description: z.string().trim().max(2000).nullable().optional(), isPublic: z.boolean().optional(), coverUrl: z.string().url().nullable().optional() }).parse(req.body);
        const playlist = await prisma.playlist.findFirst({ where: { id: req.params.playlistId, ownerId: req.user.id, deletedAt: null } });
        if (!playlist)
            throw new HttpError(404, "Playlist not found");
        success(res, await prisma.playlist.update({ where: { id: playlist.id }, data: input }));
    }
    catch (error) {
        next(error);
    }
});
communityRouter.delete("/playlists/:playlistId", async (req, res, next) => {
    try {
        const playlist = await prisma.playlist.findFirst({ where: { id: req.params.playlistId, ownerId: req.user.id, deletedAt: null } });
        if (!playlist)
            throw new HttpError(404, "Playlist not found");
        await prisma.playlist.update({ where: { id: playlist.id }, data: { deletedAt: new Date() } });
        success(res, { deleted: true });
    }
    catch (error) {
        next(error);
    }
});
communityRouter.post("/playlists/:playlistId/tracks", async (req, res, next) => {
    try {
        const input = z.object({ songId: z.string().min(1) }).parse(req.body);
        const playlist = await prisma.playlist.findFirst({ where: { id: req.params.playlistId, ownerId: req.user.id, deletedAt: null }, include: { tracks: true } });
        if (!playlist)
            throw new HttpError(404, "Playlist not found");
        const track = await prisma.playlistTrack.create({ data: { playlistId: playlist.id, songId: input.songId, position: playlist.tracks.length } });
        success(res, track, 201);
    }
    catch (error) {
        next(error);
    }
});
communityRouter.delete("/playlists/:playlistId/tracks/:trackId", async (req, res, next) => {
    try {
        const playlist = await prisma.playlist.findFirst({ where: { id: req.params.playlistId, ownerId: req.user.id, deletedAt: null } });
        if (!playlist)
            throw new HttpError(404, "Playlist not found");
        await prisma.playlistTrack.deleteMany({ where: { id: req.params.trackId, playlistId: playlist.id } });
        success(res, { removed: true });
    }
    catch (error) {
        next(error);
    }
});
