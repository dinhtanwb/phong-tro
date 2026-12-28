import { writeFile } from "node:fs/promises";
import { contains } from "./osm";
import { distinctStreets } from "./osm-streets";
import { loadBoundaries, loadStreets } from "./overpass";

// Lấy tên đường của từng phường, xã, đặc khu từ OpenStreetMap rồi lưu vào dự án.
// Dữ liệu theo giấy phép ODbL, phải ghi nguồn.
const OUTPUT = "src/infrastructure/areas/hcmc-streets.json";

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
for (const { name, line } of await loadStreets()) {
  // Một đoạn đường có thể đi qua nhiều phường. Lấy trung điểm từng khúc, vì đầu mút hay nằm đúng trên ranh giới.
  const passed = new Set<string>();
  for (let i = 1; i < line.length; i++) {
    const ward = wardAt((line[i - 1]!.lat + line[i]!.lat) / 2, (line[i - 1]!.lon + line[i]!.lon) / 2);
    if (ward) passed.add(ward);
  }
  for (const ward of passed) byWard.set(ward, [...(byWard.get(ward) ?? []), name]);
}

const rows = [...byWard].toSorted(([a], [b]) => a.localeCompare(b, "vi", { numeric: true })).map(([ward, names]) => [ward, distinctStreets(names)] as const);
const total = rows.reduce((sum, [, names]) => sum + names.length, 0);
// Không ghi đè dữ liệu tốt bằng một phản hồi thiếu.
if (rows.length < 150 || total < 5000) throw new Error(`Phản hồi không đầy đủ: ${total} tên đường ở ${rows.length} khu vực.`);

await writeFile(OUTPUT, `{\n${rows.map(([ward, names]) => `  ${JSON.stringify(ward)}: ${JSON.stringify(names)}`).join(",\n")}\n}\n`);
console.log(`Đã lưu ${total} tên đường ở ${rows.length} khu vực vào ${OUTPUT}.`);
