import { Router } from "express";
import multer from "multer";
import path from "node:path";
import crypto from "node:crypto";
import fs from "node:fs";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { success } from "../lib/http.js";
export const uploadRouter = Router();
uploadRouter.use(requireAuth);
const uploadDir = path.resolve(process.env.UPLOAD_DIR || "./uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const audioTypes = new Set(["audio/mpeg", "audio/mp4", "audio/wav", "audio/aac"]);
const videoTypes = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const documentTypes = new Set(["application/pdf", "application/epub+zip"]);
const storage = multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDir),
    filename: (_req, file, callback) => {
        const ext = path.extname(file.originalname).toLowerCase().slice(0, 10);
        callback(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: 500 * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
        if ([...imageTypes, ...audioTypes, ...videoTypes, ...documentTypes].includes(file.mimetype))
            callback(null, true);
        else
            callback(new Error("Unsupported media type"));
    }
});
uploadRouter.post("/", upload.single("file"), (req, res, next) => {
    try {
        if (!req.file) {
            res.status(400).json({ success: false, error: { code: "NO_FILE", message: "A file is required" } });
            return;
        }
        const input = z.object({ kind: z.enum(["image", "audio", "video", "document"]) }).parse(req.body);
        const allowed = input.kind === "image" ? imageTypes : input.kind === "audio" ? audioTypes : input.kind === "video" ? videoTypes : documentTypes;
        if (!allowed.has(req.file.mimetype)) {
            fs.unlinkSync(req.file.path);
            res.status(400).json({ success: false, error: { code: "INVALID_MEDIA_TYPE", message: "File type does not match upload kind" } });
            return;
        }
        success(res, { url: `/uploads/${req.file.filename}`, fileName: req.file.originalname, mimeType: req.file.mimetype, size: req.file.size }, 201);
    }
    catch (error) {
        if (req.file)
            fs.unlinkSync(req.file.path);
        next(error);
    }
});
