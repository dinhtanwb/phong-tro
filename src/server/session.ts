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

export const getSessionToken = async () => (await cookies()).get(COOKIE)?.value ?? "";

/** Người đang đăng nhập, hoặc null. Khách chưa đăng nhập thì không tốn truy vấn nào. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = await getSessionToken();
  return token ? getAccounts().findUser(token) : null;
});

export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return;
  // Xóa cookie trước: dù cơ sở dữ liệu lỗi thì trình duyệt này vẫn thoát tài khoản.
  store.delete(COOKIE);
  try {
    await getAccounts().close(token);
  } catch (error) {
    console.error("Chưa hủy được phiên trong cơ sở dữ liệu:", error instanceof Error ? error.message : "không rõ");
  }
}
