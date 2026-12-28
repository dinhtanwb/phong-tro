import type { ImageUrls } from "../../core/listings/ports";

/** baseUrl trống: ảnh tải lên nằm trên máy, xem local-storage.ts. Ảnh mẫu luôn nằm trong thư mục public của ứng dụng. */
export function createImageUrls(baseUrl = ""): ImageUrls {
  const base = baseUrl.replace(/\/+$/, "") || "/anh";
  return { toPublicUrl: (key) => `${key.startsWith("samples/") ? "" : base}/${key.split("/").map(encodeURIComponent).join("/")}` };
}
