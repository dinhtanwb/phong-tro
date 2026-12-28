const BASE = "http://noi-bo";

/** Trang cần quay lại sau khi đăng nhập. Chỉ nhận đường dẫn trong trang web này, để không ai lợi dụng dẫn sang trang giả. */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || !URL.canParse(value, BASE)) return "/";
  const url = new URL(value, BASE);
  const path = url.pathname + url.search;
  return url.origin === BASE && !path.startsWith("//") ? path : "/";
}
