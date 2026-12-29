import { writeFile } from "node:fs/promises";
import { contains } from "./osm";
import { distinctStreets, streetKey } from "./osm-streets";
import { loadBoundaries, loadHouses, loadStreets } from "./overpass";
import { housesByStreet, middleOf, type Piece } from "./street-places";

// Lấy tên đường, vị trí đường và số nhà của từng phường, xã, đặc khu từ OpenStreetMap rồi lưu vào dự án.
// Dữ liệu theo giấy phép ODbL, phải ghi nguồn.
const OUTPUT = "src/infrastructure/areas/hcmc-streets.json";
const PLACES_OUTPUT = "src/infrastructure/areas/hcmc-places.json";

const { wards } = await loadBoundaries();
const boxes = wards.map((ward) => {
  const [xs, ys] = [ward.segments.flatMap(([x1, , x2]) => [x1, x2]), ward.segments.flatMap(([, y1, , y2]) => [y1, y2])];
  const min = (values: number[]) => values.reduce((a, b) => Math.min(a, b));
  const max = (values: number[]) => values.reduce((a, b) => Math.max(a, b));
  return { ward, west: min(xs), east: max(xs), south: min(ys), north: max(ys) };
});
const wardAt = (lat: number, lon: number) =>
  boxes.find((box) => lon >= box.west && lon <= box.east && lat >= box.south && lat <= box.north && contains(box.ward, lat, lon))?.ward.name;

const byWard = new Map<string, string[]>();
/** Các khúc đường nằm trong từng phường, theo khóa tên đường. */
const pieces = new Map<string, Map<string, Piece[]>>();
for (const { name, line } of await loadStreets()) {
  // Một đoạn đường có thể đi qua nhiều phường. Lấy trung điểm từng khúc, vì đầu mút hay nằm đúng trên ranh giới.
  const passed = new Set<string>();
  for (let i = 1; i < line.length; i++) {
    const ward = wardAt((line[i - 1]!.lat + line[i]!.lat) / 2, (line[i - 1]!.lon + line[i]!.lon) / 2);
    if (!ward) continue;
    passed.add(ward);
    const streets = pieces.get(ward) ?? new Map<string, Piece[]>();
    pieces.set(ward, streets.set(streetKey(name), [...(streets.get(streetKey(name)) ?? []), [line[i - 1]!, line[i]!]]));
  }
  for (const ward of passed) byWard.set(ward, [...(byWard.get(ward) ?? []), name]);
}

const rows = [...byWard].toSorted(([a], [b]) => a.localeCompare(b, "vi", { numeric: true })).map(([ward, names]) => [ward, distinctStreets(names)] as const);
const total = rows.reduce((sum, [, names]) => sum + names.length, 0);
const houses = Map.groupBy(await loadHouses(), ({ lat, lon }) => wardAt(lat, lon) ?? "");
const places = rows.map(([ward, names]) => {
  const streets = pieces.get(ward)!;
  const numbers = housesByStreet(houses.get(ward) ?? [], streets);
  return [ward, names.map((name) => [name, middleOf(streets.get(streetKey(name))!), numbers.get(streetKey(name)) ?? []] as const)] as const;
});
const houseTotal = places.reduce((sum, [, streets]) => sum + streets.reduce((count, [, , numbers]) => count + numbers.length, 0), 0);
// Không ghi đè dữ liệu tốt bằng một phản hồi thiếu.
if (rows.length < 150 || total < 5000) throw new Error(`Phản hồi không đầy đủ: ${total} tên đường ở ${rows.length} khu vực.`);
if (houseTotal < 10_000) throw new Error(`Phản hồi không đầy đủ: ${houseTotal} số nhà.`);

await writeFile(OUTPUT, `{\n${rows.map(([ward, names]) => `  ${JSON.stringify(ward)}: ${JSON.stringify(names)}`).join(",\n")}\n}\n`);
console.log(`Đã lưu ${total} tên đường ở ${rows.length} khu vực vào ${OUTPUT}.`);
await writeFile(PLACES_OUTPUT, `{\n${places.map(([ward, streets]) => `  ${JSON.stringify(ward)}: ${JSON.stringify(streets)}`).join(",\n")}\n}\n`);
console.log(`Đã lưu vị trí các đường và ${houseTotal} số nhà vào ${PLACES_OUTPUT}.`);
