import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { contentSecurityPolicy } from "./app/browser-security";

export function proxy(request: NextRequest) {
  const policy = contentSecurityPolicy(randomBytes(16).toString("base64"), { imageBaseUrl: process.env.IMAGE_BASE_URL, isDev: process.env.NODE_ENV === "development" });
  // Next.js đọc mã từ tiêu đề của yêu cầu rồi tự gắn vào mọi script của nó.
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [{
    // Bỏ qua API và tệp tĩnh (đường dẫn có dấu chấm). Trang tải trước không cần, vì trình duyệt không chạy nó như một trang.
    source: "/((?!api/|_next/|.*\\.).*)",
    missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }],
  }],
};
