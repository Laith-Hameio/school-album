import { Router, Request, Response } from "express";
import multer, { FileFilterCallback } from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { requireAdmin } from "../auth";
import { insertPhoto, getPhoto, deletePhoto, PhotoRow } from "../db";

const router = Router();

const UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = new Set(["image/jpeg", "image/png"]);
const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_FILES = 20;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = file.mimetype === "image/png" ? ".png" : ".jpg";
    const unique = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
    cb(null, unique);
  },
});

function fileFilter(_req: Request, file: Express.Multer.File, cb: FileFilterCallback): void {
  if (ALLOWED.has(file.mimetype)) cb(null, true);
  else cb(new Error("Only .jpg and .png files are allowed"));
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE, files: MAX_FILES },
});

// POST /api/admin/upload  (multipart: files[])
router.post("/upload", requireAdmin, (req: Request, res: Response) => {
  upload.array("files", MAX_FILES)(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({ error: "Each file must be 5MB or smaller" });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    if (err) {
      res.status(400).json({ error: (err as Error).message });
      return;
    }

    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0) {
      res.status(400).json({ error: "No valid files uploaded" });
      return;
    }

    // 💡 التعديل هنا: استخراج التصنيف من الطلب، وإذا لم يتم إرساله نعتبره "Alle"
    const category = typeof req.body.category === "string" ? req.body.category : "Alle";

    const saved = files.map((f) => {
      insertPhoto.run({
        filename: f.filename,
        original: f.originalname,
        mimetype: f.mimetype,
        size: f.size,
        category: category, // 💡 إرسال التصنيف إلى قاعدة البيانات
      });
      return { filename: f.filename, original: f.originalname, category };
    });

    res.status(201).json({ uploaded: saved.length, files: saved });
  });
});

// DELETE /api/admin/photos/:id
router.delete("/photos/:id", requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const row = getPhoto.get(id) as PhotoRow | undefined;
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const filePath = path.join(UPLOAD_DIR, row.filename);
  fs.promises.unlink(filePath).catch(() => undefined); // tolerate missing file
  deletePhoto.run(id);
  res.json({ deleted: id });
});

export default router;