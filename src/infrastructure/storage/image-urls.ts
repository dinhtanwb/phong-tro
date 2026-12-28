import type { ImageUrls } from "../../core/listings/ports";

/** baseUrl trống: ảnh nằm trong thư mục public của ứng dụng. */
export function createImageUrls(baseUrl = ""): ImageUrls {
  const base = baseUrl.replace(/\/+$/, "");
  return { toPublicUrl: (key) => `${base}/${key.split("/").map(encodeURIComponent).join("/")}` };
}
