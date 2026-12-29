export const MIN_IMAGES = 3;
export const MAX_IMAGES = 15;
/** Nơi chạy web (Vercel, Netlify) chỉ nhận tối đa khoảng 4,5 MB mỗi yêu cầu. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const KEY = new RegExp(`^tin/(${UUID})/${UUID}\\.(?:jpg|png|webp)$`);

/** Khóa ảnh gồm id người tải lên, nên biết ngay ảnh của ai mà không cần tra thêm bảng. */
export const newImageKey = (ownerId: string, type: ImageType) => `tin/${ownerId}/${crypto.randomUUID()}.${EXTENSIONS[type]}`;
/** Khóa mới cho bản chép của một ảnh, giữ nguyên đuôi tệp. */
export const copiedImageKey = (ownerId: string, key: string) => `tin/${ownerId}/${crypto.randomUUID()}${key.slice(key.lastIndexOf("."))}`;
export const isImageKey = (value: string) => KEY.test(value);
export const isOwnImage = (ownerId: string, key: string) => KEY.exec(key)?.[1] === ownerId;

export type ImageType = "image/jpeg" | "image/png" | "image/webp";
const EXTENSIONS: Record<ImageType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Nhận dạng theo nội dung tệp, không tin tên tệp hay kiểu do trình duyệt khai báo. */
export function detectImageType(bytes: Uint8Array): ImageType | null {
  const startsWith = (signature: number[], offset = 0) => signature.every((byte, i) => bytes[offset + i] === byte);
  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // "RIFF" .... "WEBP"
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}
