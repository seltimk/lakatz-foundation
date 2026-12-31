import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import path from "node:path";
import fs from "node:fs";
import { authRouter } from "./routes/auth.js";
import { catalogRouter } from "./routes/catalog.js";
import { communityRouter } from "./routes/community.js";
import { churchRouter } from "./routes/church.js";
import { adminRouter } from "./routes/admin.js";
import { uploadRouter } from "./routes/uploads.js";
import { errorHandler } from "./middleware/error.js";
import { getJwtAccessSecret } from "./lib/config.js";
if (process.env.NODE_ENV !== "test") {
    getJwtAccessSecret();
}
const app = express();
const port = Number(process.env.PORT || process.env.API_PORT || 4000);
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }));
const uploadDir = path.resolve(process.env.UPLOAD_DIR || "./uploads");
fs.mkdirSync(uploadDir, { recursive: true });
app.use("/uploads", express.static(uploadDir));
app.get("/api/health", (_req, res) => res.json({ success: true, data: { status: "ok" } }));
app.get("/api/docs", (_req, res) => res.json({
    success: true,
    data: {
        title: "Lakatz REST API",
        version: "1.0",
        authentication: "Bearer JWT access token",
        routeGroups: {
            auth: ["/api/auth/register", "/api/auth/login", "/api/auth/refresh", "/api/auth/logout", "/api/auth/me", "/api/auth/profile"],
            catalog: ["/api/catalog/sermons", "/api/catalog/songs", "/api/catalog/books", "/api/catalog/reels", "/api/catalog/search"],
            community: ["/api/community/follow", "/api/community/like", "/api/community/reactions", "/api/community/comments", "/api/community/save", "/api/community/reports", "/api/community/library", "/api/community/playlists"],
            churches: ["/api/churches/applications", "/api/churches/mine", "/api/churches/:churchId/sermons"],
            administration: ["/api/admin/overview", "/api/admin/churches", "/api/admin/users", "/api/admin/reports", "/api/admin/actions", "/api/admin/audit"],
            uploads: ["/api/uploads"]
        }
    }
}));
app.use("/api/auth", authRouter);
app.use("/api/catalog", catalogRouter);
app.use("/api/community", communityRouter);
app.use("/api/churches", churchRouter);
app.use("/api/admin", adminRouter);
app.use("/api/uploads", uploadRouter);
app.use((_req, res) => res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Route not found" } }));
app.use(errorHandler);
if (process.env.NODE_ENV !== "test") {
    app.listen(port, () => console.log(`Lakatz API listening on http://localhost:${port}`));
}
export { app };
