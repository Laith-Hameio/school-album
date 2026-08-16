import { Router, Request, Response } from "express";
import archiver from "archiver";
import path from "path";
import fs from "fs";
import { listPhotos, PhotoRow } from "../db";

const router = Router();
const UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads");

// GET /api/photos
router.get("/photos", (_req: Request, res: Response) => {
  const rows = listPhotos.all() as PhotoRow[];
  res.json(
    rows.map((r) => ({
      id: r.id,
      filename: r.filename,
      original: r.original,
      size: r.size,
      uploadedAt: r.uploaded_at,
      url: `/uploads/${r.filename}`,
    }))
  );
});

// GET /api/download-all  -> streams a zip
router.get("/download-all", (_req: Request, res: Response) => {
  const rows = listPhotos.all() as PhotoRow[];
  if (rows.length === 0) {
    res.status(404).json({ error: "No photos to download" });
    return;
  }

  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", 'attachment; filename="school-album.zip"');

  const archive = archiver("zip", { zlib: { level: 6 } });
  archive.on("error", (err) => {
    // Headers may already be flushed; destroy the stream cleanly.
    console.error("Archive error:", err);
    res.destroy(err);
  });
  archive.pipe(res);

  for (const r of rows) {
    const filePath = path.join(UPLOAD_DIR, r.filename);
    if (fs.existsSync(filePath)) {
      archive.file(filePath, { name: r.original });
    }
  }
  archive.finalize();
});

export default router;