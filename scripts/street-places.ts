import { cleanStreet, streetKey } from "./osm-streets";
import { metersToLine, type LatLon } from "./osm";
import type { House } from "./overpass";

export type Piece = [LatLon, LatLon];
/** Vĩ độ, kinh độ. 5 chữ số thập phân là chính xác tới khoảng 1 m. */
type Place = [latitude: number, longitude: number];

const round = (degrees: number) => Math.round(degrees * 1e5) / 1e5;
const toPlace = ({ lat, lon }: LatLon): Place => [round(lat), round(lon)];

/** Điểm nằm trên đường, gần trọng tâm của các khúc nhất. Trọng tâm của đường cong có thể nằm ngoài đường. */
export function middleOf(pieces: Piece[]): Place {
  const parts = pieces.map(([a, b]) => ({ lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2, length: Math.hypot(a.lat - b.lat, a.lon - b.lon) }));
  const total = parts.reduce((sum, { length }) => sum + length, 0) || 1;
  const center = { lat: parts.reduce((sum, part) => sum + part.lat * part.length, 0) / total, lon: parts.reduce((sum, part) => sum + part.lon * part.length, 0) / total };
  const away = (part: LatLon) => Math.hypot(part.lat - center.lat, part.lon - center.lon);
  return toPlace(parts.reduce((best, part) => (away(part) < away(best) ? part : best)));
}

/** Nhà mặt tiền phải sát đường. Nhà trong hẻm (số có dấu "/") được ở sâu hơn. Xa hơn nữa thường là ghi nhầm tên đường. */
const MAX_METERS = { front: 80, alley: 400 };

/** Số nhà theo khóa tên đường, bỏ nhà ghi tên đường không có trong phường. */
export function housesByStreet(houses: House[], streets: ReadonlyMap<string, Piece[]>): Map<string, [number: string, ...Place][]> {
  const found = new Map<string, Map<string, [string, ...Place]>>();
  for (const house of houses) {
    const number = house.number.replace(/\s+/g, "").toUpperCase();
    if (!/^\d+\p{L}?(?:\/\d+\p{L}?)*$/u.test(number)) continue;
    // Có người gõ chữ Ð của tiếng Iceland thay cho Đ, hoặc "Dương" thay cho "Đường".
    const raw = house.street.normalize("NFC").replaceAll("Ð", "Đ");
    const key = [raw, raw.replace(/^dương /iu, "")].map((name) => streetKey(cleanStreet(name) ?? "")).find((name) => streets.has(name));
    if (key === undefined) continue;
    const meters = Math.min(...streets.get(key)!.map((piece) => metersToLine(house, piece)));
    if (meters > (number.includes("/") ? MAX_METERS.alley : MAX_METERS.front)) continue;
    const numbers = found.get(key) ?? new Map<string, [string, ...Place]>();
    if (!numbers.has(number)) numbers.set(number, [number, ...toPlace(house)]);
    found.set(key, numbers);
  }
  return new Map([...found].map(([key, numbers]) => [key, [...numbers.values()].toSorted(([a], [b]) => a.localeCompare(b, "vi", { numeric: true }))]));
}
