import "server-only";

/** Không lấy tên miền từ yêu cầu gửi tới: kẻ xấu có thể giả mạo để liên kết trong thư dẫn sang trang của họ. */
function appUrl(path: string): URL {
  const base = process.env.APP_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:3000");
  if (!base) throw new Error("Thiếu APP_URL. Xem .env.example.");
  return new URL(path, base);
}

/** Địa chỉ đầy đủ của một trang công khai. */
export const publicUrl = (path: string) => appUrl(path).href;

/** Địa chỉ gốc để ghép link ảnh khi chia sẻ. Thiếu hoặc sai APP_URL thì chỉ mất ảnh xem trước, không làm hỏng trang. */
export function siteBase(): URL | undefined {
  try {
    return appUrl("/");
  } catch {
    return undefined;
  }
}

/** Báo lỗi thiếu APP_URL ngay khi gọi, trước khi tạo mã. */
function linkTo(path: string) {
  const url = appUrl(path);
  return (code: string) => {
    url.searchParams.set("ma", code);
    return url.href;
  };
}

export const verifyEmailLink = () => linkTo("/xac-nhan-email");
export const resetPasswordLink = () => linkTo("/dat-lai-mat-khau");

/** Trang người thuê thấy, và trang riêng của chủ trọ. */
export const listingLinks = (id: string) => ({
  listing: appUrl(`/phong/${encodeURIComponent(id)}`).href,
  own: appUrl(`/tin-cua-toi/${encodeURIComponent(id)}`).href,
});
