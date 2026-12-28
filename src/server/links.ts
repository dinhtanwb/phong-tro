import "server-only";

/** Không lấy tên miền từ yêu cầu gửi tới: kẻ xấu có thể giả mạo để liên kết trong thư dẫn sang trang của họ. */
function appUrl(path: string, code: string): string {
  const base = process.env.APP_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:3000");
  if (!base) throw new Error("Thiếu APP_URL. Xem .env.example.");
  const url = new URL(path, base);
  url.searchParams.set("ma", code);
  return url.href;
}

/** Báo lỗi thiếu APP_URL ngay khi gọi, trước khi tạo mã. */
function linkTo(path: string) {
  appUrl(path, "");
  return (code: string) => appUrl(path, code);
}

export const verifyEmailLink = () => linkTo("/xac-nhan-email");
export const resetPasswordLink = () => linkTo("/dat-lai-mat-khau");
