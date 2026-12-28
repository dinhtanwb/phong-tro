import { metersToLine, type LatLon } from "./osm";

export type StreetLine = { name: string; line: LatLon[] };

/** Đường cách khuôn viên không quá mức này coi như sát trường: nửa lòng đường cộng vỉa hè. */
const ADJACENT_METERS = 25;
/** Không có đường nào sát trường thì lấy một đường gần nhất trong khoảng này, ví dụ trường nằm trong hẻm. */
const FALLBACK_METERS = 300;
const CELL = 0.005;

/** Chia bản đồ thành ô để mỗi trường chỉ xét các đường ở gần. */
export function createStreetFinder(streets: StreetLine[]) {
  const cells = new Map<string, Set<StreetLine>>();
  const cellOf = (value: number) => Math.floor(value / CELL);
  for (const street of streets) {
    for (let i = 1; i < street.line.length; i++) {
      const [a, b] = [street.line[i - 1]!, street.line[i]!];
      for (let y = cellOf(Math.min(a.lat, b.lat)); y <= cellOf(Math.max(a.lat, b.lat)); y++) {
        for (let x = cellOf(Math.min(a.lon, b.lon)); x <= cellOf(Math.max(a.lon, b.lon)); x++) {
          const key = `${y},${x}`;
          cells.set(key, (cells.get(key) ?? new Set()).add(street));
        }
      }
    }
  }

  /** Tên các đường sát khuôn viên, gần trước. */
  return (outline: LatLon[]): string[] => {
    const nearby = new Set<StreetLine>();
    for (const key of new Set(outline.map(({ lat, lon }) => `${cellOf(lat)},${cellOf(lon)}`))) {
      const [y, x] = key.split(",").map(Number) as [number, number];
      for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) cells.get(`${y + dy},${x + dx}`)?.forEach((street) => nearby.add(street));
    }
    const distances = new Map<string, number>();
    for (const { name, line } of nearby) {
      const distance = Math.min(...outline.map((point) => metersToLine(point, line)));
      distances.set(name, Math.min(distance, distances.get(name) ?? Infinity));
    }
    const sorted = [...distances].toSorted((a, b) => a[1] - b[1]);
    const adjacent = sorted.filter(([, distance]) => distance <= ADJACENT_METERS);
    return (adjacent.length > 0 ? adjacent : sorted.slice(0, 1).filter(([, distance]) => distance <= FALLBACK_METERS)).map(([name]) => name);
  };
}
