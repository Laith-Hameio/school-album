import { Request, Response, NextFunction } from "express";

export interface AuthedRequest extends Request {
  isAdmin?: boolean;
}

// 💡 ضع الـ IP الخاص ببيانات هاتفك هنا (نفس الذي وضعته في الواجهة الأمامية)
const ADMIN_IP = "ضع_الايبي_هنا";

export function requireAdmin(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): void {
  // استخراج الـ IP الخاص بالطلب من الهيدر أو من الاتصال المباشر
  const clientIp = 
    (req.headers['x-forwarded-for'] as string)?.split(',')[0] || 
    req.socket.remoteAddress || 
    req.ip;

  // طباعة الـ IP في الكونسول (Terminal) لتسهيل المراقبة أثناء الاختبار
  console.log("محاولة وصول من الـ IP التالي:", clientIp);

  // السماح بالدخول إذا كان الـ IP يطابق هاتفك، أو إذا كنت تجرب من نفس اللابتوب (localhost)
  if (clientIp === ADMIN_IP || clientIp === "::1" || clientIp === "127.0.0.1") {
    req.isAdmin = true;
    next(); // السماح بمرور طلب الحذف أو الرفع
  } else {
    // رفض أي محاولة وصول من IP غير معروف
    res.status(403).json({ error: "Forbidden: Access denied for this IP" });
  }
}