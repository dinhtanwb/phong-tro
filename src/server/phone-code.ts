import "server-only";
import { createHmac } from "node:crypto";
import { normalizePhone } from "@/core/listings/contact";

/** Mã 6 số của một người với một số điện thoại. Tính lại được từ khóa bí mật nên không phải lưu. Đổi số thì mã đổi theo. */
export function phoneCode(userId: string, phone: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("Thiếu AUTH_SECRET. Xem .env.example.");
  const hash = createHmac("sha256", secret).update(`xac-thuc-so:${userId}:${phone}`).digest();
  return String(hash.readUInt32BE(0) % 1_000_000).padStart(6, "0");
}

/** Số của admin để nhận mã. null thì chưa mở việc xác thực số. */
export const verifyPhoneNumber = () => normalizePhone(process.env.VERIFY_PHONE ?? null);
