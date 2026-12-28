import { streetName } from "../src/core/listings/streets";

const NOT_STREETS = /^(?:đường )*(?:h[ẻèe]m|ngõ|ngách|kiệt|vòng xoay|bùng binh|hầm|nút giao|ngã (?:ba|tư|năm|sáu)|nhánh|lối|lô|khu|đi|cao tốc|đường cao tốc|đường vào|đường nội bộ|đường dẫn|quay đầu|cầu vượt|chung cư|nội khu|chui|ga đi|ga đến|căn hộ|ktx|dự án|tòa|stage)(?=[\s\d]|$)/iu;

// "Đường 232 Cao Lỗ" là số nhà đầu hẻm. "3 Tháng 2" và "Đường số 3 KDC Him Lam" thì đúng là tên đường.
const HOUSE_NUMBER = /^(?:đường )?(?:số )?\d+\p{L}? (?!tháng\s|kdc\s|khu\s|tm-)\p{L}+/iu;

// Mã kỹ thuật và chú thích tiếng Anh, không phải tên đường.
const NOT_NAMES = /_|\b(?:access road|ramp|bridge)\b/i;

/** Lỗi gõ và cách viết khác của cùng một đường, đã đối chiếu vị trí trên bản đồ. Tên gần giống nhưng nằm cách xa nhau thì không đưa vào đây. */
const FIXES = new Map([
  ["Ba Tháng Hai", "3 Tháng 2"], ["Ba Mươi Tháng Tư", "30 Tháng 4"], ["Một Tháng Mười Hai", "1 Tháng 12"], ["Hai Mươi Tháng Tám", "20 Tháng 8"],
  ["Hai Mươi Tháng Mười Hai", "20 Tháng 12"], ["Hai Mươi Tám Tháng Tư", "28 Tháng 4"], ["Cách Mạng Tháng 8", "Cách Mạng Tháng Tám"],
  ["To Hien Thanh", "Tô Hiến Thành"], ["Nguyễn Địa Lộ", "Nguyễn Địa Lô"], ["Nguyễn Đồng Chi", "Nguyễn Đổng Chi"], ["Bông Văn Dìa", "Bông Văn Dĩa"],
  ["Trần Quang Qườn", "Trần Quang Quờn"], ["Trấn Đại Nghĩa", "Trần Đại Nghĩa"], ["Bĩnh Giã", "Bình Giã"], ["Làm Viên", "Lâm Viên"], ["Sincô", "Sinco"], ["Thich Thiện Hòa", "Thích Thiện Hòa"],
  ["DX-065", "ĐX 065"], ["Đế số 1", "Đê số 1"], ["Tán Hiép 11", "Tân Hiệp 11"], ["Tán Hiệp 8-1", "Tân Hiệp 8-1"], ["Tân Thời Nhì 19", "Tân Thới Nhì 19"],
].map(([wrong, right]) => [wrong!.toLowerCase(), right!]));

/** "Hoà" thành "Hòa", "Thuỷ" thành "Thủy". Không đổi "Quý" hay "Hoàng". */
const moveTone = (text: string) =>
  text.replace(/(?<!q)(?:o[àáảãạèéẻẽẹ]|u[ỳýỷỹỵ])(?!\p{L})/giu, (pair) => {
    const [vowel, tone] = [...pair.charAt(1).normalize("NFD")];
    return (pair.charAt(0) + tone).normalize("NFC") + vowel;
  });

/** Sửa chữ "Đường", "số" gõ sai dấu và tên tiếng Anh. Chỉ sửa trước số hoặc mã, để không đụng tới họ Dương. */
const fixSpelling = (text: string) =>
  moveTone(text)
    .replace(/^[dđ][uưừứ][oơờớòó]ng (?=s[oôốồ] ?\d|\p{L}{0,3} ?\d|\p{L}$)/iu, "Đường ")
    .replace(/(?<=^|\s)s[oôồ] (?=\d)/iu, "số ")
    .replace(/^road number (?=\d)/i, "Đường số ")
    .replace(/ avenue$/i, "");

/** Tên đường để chọn trong bộ lọc. null: hẻm, cầu, vòng xoay, cao tốc hoặc lối đi. */
export function cleanStreet(raw: string, isBridge = false): string | null {
  const text = fixSpelling(raw.normalize("NFC").replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim());
  if (text.length < 2 || text.length > 60 || /[;/]/.test(text) || NOT_STREETS.test(text) || NOT_NAMES.test(text) || HOUSE_NUMBER.test(text) || (isBridge && /^cầu /iu.test(text))) return null;
  // Cùng một đường, bản đồ ghi khi thì "Số 5", khi thì "Đường Số 5".
  const plain = streetName(text);
  // "Đường D", "Đường N": tên tạm trong khu dân cư, không đủ để tìm ra địa chỉ.
  if (/^\p{L}$/u.test(plain)) return null;
  const name = (FIXES.get(plain.toLowerCase()) ?? plain).replace(/^(?:đường )?số (?=\d)/iu, "Đường số ").replace(/^(?:đường )?(\d+) tháng (?=\d+$)/iu, "Đường $1 Tháng ").replace(/^(quốc|tỉnh|hương) lộ/iu, (road) => road.charAt(0).toUpperCase() + road.slice(1).toLowerCase());
  return name.charAt(0).toLocaleUpperCase("vi") + name.slice(1);
}

/** Hai tên cùng khóa là một đường: "D 19" và "D19", "ĐX-022" và "ĐX 022". Vẫn phân biệt "Đường số 3-1" với "Đường số 31". */
export const streetKey = (name: string) =>
  name.toLowerCase().replace(/\s*[-+]\s*|(?<=\d)\.(?=\d)/g, "-").replace(/(?<=\p{L})[\s.-]+(?=\d)/gu, "");

/** Bỏ tên chỉ khác cách viết hoa hoặc dấu cách, giữ cách viết gặp nhiều nhất, rồi xếp theo bảng chữ cái. */
export function distinctStreets(names: string[]): string[] {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  const best = new Map<string, string>();
  for (const [name, total] of counts) {
    const key = streetKey(name);
    const current = best.get(key);
    if (current === undefined || total > counts.get(current)!) best.set(key, name);
  }
  return [...best.values()].toSorted((a, b) => a.localeCompare(b, "vi", { numeric: true }));
}
