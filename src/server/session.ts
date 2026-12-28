import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { CurrentUser, Session } from "@/core/accounts/ports";
import { getAccounts } from "./container";

const COOKIE = "phien";

export async function saveSession({ token, expiresAt }: Session) {
  (await cookies()).set(COOKIE, token, {
    expires: expiresAt,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    // Lúc phát triển, mở bằng điện thoại qua địa chỉ http trong mạng nhà vẫn đăng nhập được.
    secure: process.env.NODE_ENV === "production",
  });
}

/** Người đang đăng nhập, hoặc null. Khách chưa đăng nhập thì không tốn truy vấn nào. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? getAccounts().findUser(token) : null;
});
