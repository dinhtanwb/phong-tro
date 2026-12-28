import { streetName } from "../src/core/listings/streets";

const NOT_STREETS = /^(?:đường )*(?:h[ẻèe]m|ngõ|ngách|kiệt|vòng xoay|bùng binh|hầm|nút giao|ngã (?:ba|tư|năm|sáu)|nhánh|lối|lô|khu|đi|cao tốc|đường cao tốc|đường vào|đường nội bộ|đường dẫn|quay đầu|cầu vượt|chung cư|nội khu|chui|ga đi|ga đến)(?=[\s\d]|$)/iu;

// "Đường 232 Cao Lỗ" là số nhà đầu hẻm. "3 Tháng 2" và "Đường số 3 KDC Him Lam" thì đúng là tên đường.
const HOUSE_NUMBER = /^(?:đường )?(?:số )?\d+\p{L}? (?!tháng\s|kdc\s|khu\s)\p{L}+/iu;

/** Tên đường để chọn trong bộ lọc. null: hẻm, cầu, vòng xoay, cao tốc hoặc lối đi. */
export function cleanStreet(raw: string, isBridge = false): string | null {
  const text = raw.normalize("NFC").replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  if (text.length < 2 || text.length > 60 || /[;/]/.test(text) || NOT_STREETS.test(text) || HOUSE_NUMBER.test(text) || (isBridge && /^cầu /iu.test(text))) return null;
  // Cùng một đường, bản đồ ghi khi thì "Số 5", khi thì "Đường Số 5".
  const name = streetName(text).replace(/^(?:đường )?số (?=\d)/iu, "Đường số ").replace(/^(quốc|tỉnh|hương) lộ/iu, (road) => road.charAt(0).toUpperCase() + road.slice(1).toLowerCase());
  return name.charAt(0).toLocaleUpperCase("vi") + name.slice(1);
}

/** Bỏ tên chỉ khác cách viết hoa, giữ cách viết gặp nhiều nhất, rồi xếp theo bảng chữ cái. */
export function distinctStreets(names: string[]): string[] {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  const best = new Map<string, string>();
  for (const [name, total] of counts) {
    const current = best.get(name.toLowerCase());
    if (current === undefined || total > counts.get(current)!) best.set(name.toLowerCase(), name);
  }
  return [...best.values()].toSorted((a, b) => a.localeCompare(b, "vi", { numeric: true }));
}
