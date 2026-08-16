import Database from "better-sqlite3";
import path from "path";

const db = new Database(path.join(__dirname, "..", "data.sqlite"));

db.pragma("journal_mode = WAL");

// إنشاء الجدول الأساسي
db.exec(`
  CREATE TABLE IF NOT EXISTS photos (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    filename   TEXT    NOT NULL UNIQUE,
    original   TEXT    NOT NULL,
    mimetype   TEXT    NOT NULL,
    size       INTEGER NOT NULL,
    uploaded_at TEXT   NOT NULL DEFAULT (datetime('now'))
  );
`);

// 💡 إضافة عمود التصنيف بأمان لكي لا تفقد صورك السابقة
try {
  db.exec(`ALTER TABLE photos ADD COLUMN category TEXT NOT NULL DEFAULT 'Alle'`);
} catch (err) {
  // إذا كان العمود موجوداً بالفعل، سيتجاهل الأمر بسلام
}

// تحديث واجهة البيانات لتعرف بوجود التصنيف
export interface PhotoRow {
  id: number;
  filename: string;
  original: string;
  mimetype: string;
  size: number;
  uploaded_at: string;
  category: string; // <-- تمت الإضافة هنا
}

// تحديث أمر الإدخال ليقوم بحفظ التصنيف مع الصورة
export const insertPhoto = db.prepare(
  `INSERT INTO photos (filename, original, mimetype, size, category)
   VALUES (@filename, @original, @mimetype, @size, @category)`
);

export const listPhotos = db.prepare(
  `SELECT * FROM photos ORDER BY uploaded_at DESC`
);

export const getPhoto = db.prepare(`SELECT * FROM photos WHERE id = ?`);

export const deletePhoto = db.prepare(`DELETE FROM photos WHERE id = ?`);

export default db;