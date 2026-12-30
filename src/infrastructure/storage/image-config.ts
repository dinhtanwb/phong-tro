import type { NextConfig } from "next";

const DAYS = 24 * 60 * 60;

/**
 * Máy chủ web thu nhỏ ảnh theo màn hình. Chỉ nhận ảnh từ nơi lưu ảnh của mình, để người khác không mượn máy chủ thu nhỏ ảnh của họ.
 * Ít cỡ ảnh thì đỡ tốn hạn mức xử lý ảnh của nơi chạy web. Ảnh gốc rộng nhất 1600px, xem shrink-image.ts.
 */
export function imageConfig(baseUrl = ""): NonNullable<NextConfig["images"]> {
  return {
    imageSizes: [96, 224, 384],
    deviceSizes: [640, 828, 1080, 1600],
    // Mỗi khóa ảnh chỉ có một nội dung, không bao giờ đổi.
    minimumCacheTTL: 31 * DAYS,
    localPatterns: [{ pathname: "/anh/**", search: "" }, { pathname: "/samples/**", search: "" }],
    remotePatterns: remotePatterns(baseUrl),
  };
}

/** Địa chỉ viết sai thì bỏ qua: ảnh vẫn hiện bằng bản gốc, xem photo.tsx. */
function remotePatterns(baseUrl: string) {
  if (!URL.canParse(baseUrl)) return [];
  const { protocol, hostname, port, pathname } = new URL(baseUrl);
  if (protocol !== "https:" && protocol !== "http:") return [];
  return [{ protocol: protocol === "https:" ? "https" as const : "http" as const, hostname, port, pathname: `${pathname.replace(/\/+$/, "")}/**`, search: "" }];
}
