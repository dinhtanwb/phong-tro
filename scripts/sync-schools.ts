import { writeFile } from "node:fs/promises";
import { distanceKm } from "../src/core/geo";
import type { School } from "../src/core/listings/types";
import streetsByWard from "../src/infrastructure/areas/hcmc-streets.json";
import { contains, outlineOf } from "./osm";
import { nameKey, schoolTypeOf, splitCampus, withoutDuplicates } from "./osm-schools";
import { cleanStreet, streetKey } from "./osm-streets";
import { CITY_BOX, loadBoundaries, loadStreets, query } from "./overpass";
import { createStreetFinder } from "./school-streets";

// Chạy `npm run streets:sync` trước, vì tên đường của trường phải khớp với danh sách đường.
// Lấy các trường ở TP.HCM và khu vực của từng trường từ OpenStreetMap rồi lưu vào dự án.
// Ứng dụng đọc file đã lưu, nên web không phụ thuộc API này lúc chạy. Dữ liệu theo giấy phép ODbL, phải ghi nguồn.
const OUTPUT = "src/infrastructure/areas/hcmc-schools.json";

// Mã ngắn đã nằm trên link chia sẻ và trong dữ liệu mẫu nên giữ nguyên.
const KNOWN: Omit<School, "streets">[] = [
  { code: "hcmut", name: "Trường Đại học Bách khoa", campus: "Lý Thường Kiệt", type: "dai_hoc", ward: "Phường Diên Hồng", latitude: 10.7722, longitude: 106.6577 },
  { code: "hcmus", name: "Trường Đại học Khoa học Tự nhiên", campus: "Nguyễn Văn Cừ", type: "dai_hoc", ward: "Phường Chợ Quán", latitude: 10.7626, longitude: 106.6822 },
  { code: "ueh", name: "Đại học Kinh tế TP.HCM", campus: "Nguyễn Đình Chiểu", type: "dai_hoc", ward: "Phường Xuân Hòa", latitude: 10.7831, longitude: 106.6947 },
  { code: "hutech", name: "Trường Đại học Công nghệ TP.HCM", campus: "Điện Biên Phủ", type: "dai_hoc", ward: "Phường Thạnh Mỹ Tây", latitude: 10.8018, longitude: 106.7147 },
  { code: "iuh", name: "Trường Đại học Công nghiệp TP.HCM", campus: "Nguyễn Văn Bảo", type: "dai_hoc", ward: "Phường Hạnh Thông", latitude: 10.8221, longitude: 106.6868 },
  { code: "tdtu", name: "Trường Đại học Tôn Đức Thắng", campus: "Nguyễn Hữu Thọ", type: "dai_hoc", ward: "Phường Tân Hưng", latitude: 10.7327, longitude: 106.6997 },
  { code: "hcmute", name: "Trường Đại học Công nghệ Kỹ thuật TP.HCM", campus: "Võ Văn Ngân", type: "dai_hoc", ward: "Phường Thủ Đức", latitude: 10.8528, longitude: 106.7726 },
  { code: "uit", name: "Trường Đại học Công nghệ Thông tin", campus: "Linh Trung", type: "dai_hoc", ward: "Phường Linh Xuân", latitude: 10.87, longitude: 106.8031 },
];

const elements = await query(`nwr[amenity~"^(university|college|school|kindergarten)$"][name](${CITY_BOX});out tags geom;`);
const { city, wards: boundaries } = await loadBoundaries();
const findStreets = createStreetFinder(await loadStreets());

/** Viết tên đường đúng như trong bộ lọc của khu vực đó. Đường không có trong bộ lọc thì bỏ. */
function toWardStreets(ward: string, names: (string | null)[]): string[] {
  const known = new Map(((streetsByWard as Record<string, string[]>)[ward] ?? []).map((name) => [streetKey(name), name]));
  return [...new Set(names.flatMap((name) => known.get(streetKey(name ?? "")) ?? []))];
}

const found = elements.flatMap((element): School[] => {
  const { name, campus } = splitCampus(element.tags?.name ?? "");
  const type = schoolTypeOf(name);
  const { bounds } = element;
  const latitude = element.lat ?? (bounds && (bounds.minlat + bounds.maxlat) / 2);
  const longitude = element.lon ?? (bounds && (bounds.minlon + bounds.maxlon) / 2);
  if (!type || latitude === undefined || longitude === undefined || !contains(city, latitude, longitude)) return [];
  const ward = boundaries.find((boundary) => contains(boundary, latitude, longitude))?.name;
  if (!ward) return [];
  const round = (value: number) => Number(value.toFixed(5));
  const street = element.tags?.["addr:street"]?.normalize("NFC").replace(/^Đường /, "") ?? null;
  const streets = toWardStreets(ward, [cleanStreet(street ?? ""), ...findStreets(outlineOf(element))]);
  return [{ code: `osm_${element.type[0]}${element.id}`, name, campus: campus ?? street, type, ward, streets, latitude: round(latitude), longitude: round(longitude) }];
});

const isSameSchool = (known: Omit<School, "streets">, school: School) =>
  school.type === known.type && distanceKm(known, school) < 0.6 && nameKey(school.name).startsWith(nameKey(known.name));
const known = KNOWN.map((school): School => {
  const { ward, ...rest } = school;
  const nearby = found.filter((other) => isSameSchool(school, other)).flatMap(({ streets }) => streets);
  return { ...rest, ward, streets: toWardStreets(ward, [school.campus, ...nearby]) };
});
const others = found.filter((school) => !KNOWN.some((other) => isSameSchool(other, school)));
const schools = [...known, ...withoutDuplicates(others.toSorted((a, b) => a.code.localeCompare(b.code)))];
// Không ghi đè dữ liệu tốt bằng một phản hồi thiếu.
if (schools.length < 1000) throw new Error(`Phản hồi không đầy đủ: ${schools.length} trường.`);

await writeFile(OUTPUT, `[\n${schools.map((school) => `  ${JSON.stringify(school)}`).join(",\n")}\n]\n`);
console.log(`Đã lưu ${schools.length} trường ở ${new Set(schools.map(({ ward }) => ward)).size} khu vực vào ${OUTPUT}.`);
