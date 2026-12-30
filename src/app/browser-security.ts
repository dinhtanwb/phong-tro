import { TILES } from "./map/tiles";

const originOf = (url = "") => (URL.canParse(url) && /^https?:/.test(url) ? new URL(url).origin : "");

/**
 * Trình duyệt chỉ chạy script mang mã `nonce` của đúng lần mở trang này, nên script lạ lọt vào nội dung tin cũng không chạy.
 * Thêm nguồn ảnh, script hay dịch vụ bên ngoài thì phải khai báo ở đây, nếu không trình duyệt sẽ chặn.
 */
export function contentSecurityPolicy(nonce: string, { imageBaseUrl, isDev = false }: { imageBaseUrl?: string; isDev?: boolean } = {}): string {
  return [
    "default-src 'self'",
    // Lúc phát triển, React cần eval để hiện lỗi dễ đọc.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // Bản đồ và thanh kéo giá đặt vị trí bằng thuộc tính style.
    "style-src 'self' 'unsafe-inline'",
    ["img-src 'self' data: blob:", new URL(TILES.url.replace(/[{}]/g, "")).origin, originOf(imageBaseUrl)].filter(Boolean).join(" "),
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/** Dùng cho mọi đường dẫn, kể cả tệp tĩnh. */
export const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // Trang khác chỉ biết tên miền, không biết đường dẫn: link đặt lại mật khẩu có mã bí mật.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];
