import jwt from "jsonwebtoken";
import { getJwtAccessSecret } from "../lib/config.js";
import { prisma } from "../lib/prisma.js";
export async function requireAuth(req, res, next) {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
        res.status(401).json({ success: false, error: { code: "UNAUTHORISED", message: "Authentication required" } });
        return;
    }
    let payload;
    try {
        payload = jwt.verify(header.slice(7), getJwtAccessSecret());
    } catch {
        res.status(401).json({ success: false, error: { code: "INVALID_TOKEN", message: "Invalid or expired access token" } });
        return;
    }
    if (typeof payload === "string" || typeof payload.sub !== "string") {
        res.status(401).json({ success: false, error: { code: "INVALID_TOKEN", message: "Invalid or expired access token" } });
        return;
    }
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, role: true, suspended: true, deletedAt: true } });
    if (!user || user.suspended || user.deletedAt) {
        res.status(401).json({ success: false, error: { code: "UNAUTHORISED", message: "Account unavailable" } });
        return;
    }
    req.user = { id: user.id, role: user.role };
    next();
}
export function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            res.status(403).json({ success: false, error: { code: "FORBIDDEN", message: "Insufficient permissions" } });
            return;
        }
        next();
    };
}
