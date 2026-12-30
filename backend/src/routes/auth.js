import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { loginSchema, registerSchema } from "@lakatz/shared";
import { prisma } from "../lib/prisma.js";
import { success } from "../lib/http.js";
import { getJwtAccessSecret, getTokenTtlSeconds } from "../lib/config.js";
import { HttpError } from "../middleware/error.js";
import { requireAuth } from "../middleware/auth.js";
export const authRouter = Router();
function accessToken(userId) {
    return jwt.sign({ sub: userId }, getJwtAccessSecret(), { expiresIn: getTokenTtlSeconds("JWT_ACCESS_TTL", "15m") });
}
async function refreshToken(userId) {
    const token = crypto.randomBytes(48).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    await prisma.refreshToken.create({
        data: {
            tokenHash,
            userId,
            expiresAt: new Date(Date.now() + getTokenTtlSeconds("JWT_REFRESH_TTL", "30d") * 1000)
        }
    });
    return token;
}
authRouter.post("/register", async (req, res, next) => {
    try {
        const input = registerSchema.parse(req.body);
        const existing = await prisma.user.findUnique({ where: { email: input.email } });
        if (existing)
            throw new HttpError(409, "An account with this email already exists");
        const baseUsername = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        const username = `${baseUsername}-${crypto.randomBytes(2).toString("hex")}`;
        const passwordHash = await bcrypt.hash(input.password, 12);
        const user = await prisma.user.create({
            data: { name: input.name, email: input.email, username, passwordHash, profile: { create: {} } }
        });
        success(res, {
            accessToken: accessToken(user.id),
            refreshToken: await refreshToken(user.id),
            user: { id: user.id, name: user.name, email: user.email, username: user.username, role: user.role }
        }, 201);
    }
    catch (error) {
        next(error);
    }
});
authRouter.post("/login", async (req, res, next) => {
    try {
        const input = loginSchema.parse(req.body);
        const user = await prisma.user.findUnique({ where: { email: input.email } });
        if (!user || user.deletedAt || user.suspended || !(await bcrypt.compare(input.password, user.passwordHash))) {
            throw new HttpError(401, "Invalid email or password");
        }
        success(res, {
            accessToken: accessToken(user.id),
            refreshToken: await refreshToken(user.id),
            user: { id: user.id, name: user.name, email: user.email, username: user.username, role: user.role }
        });
    }
    catch (error) {
        next(error);
    }
});
authRouter.post("/refresh", async (req, res, next) => {
    try {
        const { refreshToken: supplied } = z.object({ refreshToken: z.string().min(20) }).parse(req.body);
        const tokenHash = crypto.createHash("sha256").update(supplied).digest("hex");
        const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
        if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
            throw new HttpError(401, "Refresh token is invalid or expired");
        }
        await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
        const nextToken = await refreshToken(stored.userId);
        success(res, { accessToken: accessToken(stored.userId), refreshToken: nextToken });
    }
    catch (error) {
        next(error);
    }
});
authRouter.post("/logout", requireAuth, async (req, res, next) => {
    try {
        await prisma.refreshToken.updateMany({
            where: { userId: req.user.id, revokedAt: null },
            data: { revokedAt: new Date() }
        });
        success(res, { loggedOut: true });
    }
    catch (error) {
        next(error);
    }
});
authRouter.get("/me", requireAuth, async (req, res, next) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { id: true, name: true, email: true, username: true, role: true, avatarUrl: true, bio: true }
        });
        success(res, user);
    }
    catch (error) {
        next(error);
    }
});
authRouter.patch("/profile", requireAuth, async (req, res, next) => {
    try {
        const input = z.object({
            name: z.string().trim().min(2).max(100).optional(),
            username: z.string().trim().regex(/^[a-zA-Z0-9_-]{3,30}$/).optional(),
            bio: z.string().trim().max(500).nullable().optional(),
            avatarUrl: z.string().url().nullable().optional()
        }).parse(req.body);
        const user = await prisma.user.update({
            where: { id: req.user.id },
            data: input,
            select: { id: true, name: true, email: true, username: true, role: true, avatarUrl: true, bio: true }
        });
        success(res, user);
    }
    catch (error) {
        next(error);
    }
});
