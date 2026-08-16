import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import path from "path";
import photosRouter from "./routes/photos";
import adminRouter from "./routes/admin";

dotenv.config();

const app = express();

// إعداد CORS للسماح للواجهة بالاتصال
app.use(cors({ origin: "http://localhost:3000" }));

// رادار المراقبة
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] 🕵️‍♂️ محاولة اتصال: ${req.method} -> ${req.url}`);
  next();
});

app.use(express.json());

// Serve uploaded images statically
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api", photosRouter);
app.use("/api/admin", adminRouter);

// Fallback error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});