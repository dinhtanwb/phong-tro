import type { ImageUrls } from "../../core/listings/ports";

/** baseUrl trống: ảnh tải lên nằm trên máy, xem local-storage.ts. Ảnh mẫu luôn nằm trong thư mục public của ứng dụng. */
export function createImageUrls(baseUrl = ""): ImageUrls {
  const base = baseUrl.replace(/\/+$/, "") || "/anh";
  // Tin minh họa tạo từ trước còn giữ tên tệp .svg của bộ hình vẽ cũ, nay là ảnh chụp cùng số.
  const current = (key: string) => (key.startsWith("samples/") ? key.replace(/\.svg$/, ".jpg") : key);
  return { toPublicUrl: (key) => `${key.startsWith("samples/") ? "" : base}/${current(key).split("/").map(encodeURIComponent).join("/")}` };
}
