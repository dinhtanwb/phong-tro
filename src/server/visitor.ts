import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { takeRequest, type REQUEST_RULES } from "@/core/accounts/request-limit";
import { visitorAddress } from "@/core/accounts/visitor";
import { getRateLimiter } from "./container";

/** Địa chỉ mạng là thông tin cá nhân, nên chỉ lưu dạng đã băm kèm khóa bí mật, và tự xóa sau một ngày. */
async function currentVisitor(): Promise<string | null> {
  const address = visitorAddress((await headers()).get("x-forwarded-for"));
  const secret = process.env.AUTH_SECRET;
  return address && secret ? createHmac("sha256", secret).update(`dia-chi:${address}`).digest("base64url").slice(0, 22) : null;
}

/** Số phút người đang gửi yêu cầu phải chờ, hoặc 0. Gọi trước khi làm việc chính. */
export const limitVisitor = async (action: keyof typeof REQUEST_RULES) => takeRequest(getRateLimiter(), action, await currentVisitor());
