/** Một trang hỏng có thể báo lỗi liên tục, chỉ gửi vài lỗi đầu. */
const MAX_PER_PAGE = 3;

/** Gửi lỗi JavaScript trên máy người dùng về máy chủ. Máy chủ bỏ thông tin cá nhân trước khi lưu. */
export function sendErrors(target: Pick<Window, "addEventListener" | "location"> & { navigator: Pick<Navigator, "sendBeacon"> }) {
  let sent = 0;
  const send = (error: unknown) => {
    // Lỗi không có Error thường đến từ tiện ích của trình duyệt, không phải từ web này.
    if (!(error instanceof Error) || sent >= MAX_PER_PAGE) return;
    // Lỗi từ máy chủ đã được ghi ở máy chủ.
    if ("digest" in error) return;
    sent++;
    const body = JSON.stringify({ message: `${error.name}: ${error.message}`.slice(0, 1000), path: target.location.pathname });
    target.navigator.sendBeacon("/api/loi", body);
  };
  target.addEventListener("error", (event) => send((event as ErrorEvent).error));
  target.addEventListener("unhandledrejection", (event) => send((event as PromiseRejectionEvent).reason));
}
