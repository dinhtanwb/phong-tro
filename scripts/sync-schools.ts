import { writeFile } from "node:fs/promises";
import wards from "../src/infrastructure/areas/hcmc-wards.json";
import { distanceKm } from "../src/core/geo";
import type { School } from "../src/core/listings/types";
import { contains, nameKey, schoolTypeOf, splitCampus, toBoundary, withoutDuplicates, type OsmElement } from "./osm-schools";

// Lấy các trường ở TP.HCM và khu vực của từng trường từ OpenStreetMap rồi lưu vào dự án.
// Ứng dụng đọc file đã lưu, nên web không phụ thuộc API này lúc chạy. Dữ liệu theo giấy phép ODbL, phải ghi nguồn.
const SOURCE = "https://overpass-api.de/api/interpreter";
const OUTPUT = "src/infrastructure/areas/hcmc-schools.json";
const BOX = "8.50,106.30,11.55,107.70";

// Mã ngắn đã nằm trên link chia sẻ và trong dữ liệu mẫu nên giữ nguyên.
const KNOWN: School[] = [
  { code: "hcmut", name: "Trường Đại học Bách khoa", campus: "Lý Thường Kiệt", type: "dai_hoc", ward: "Phường Diên Hồng", latitude: 10.7722, longitude: 106.6577 },
  { code: "hcmus", name: "Trường Đại học Khoa học Tự nhiên", campus: "Nguyễn Văn Cừ", type: "dai_hoc", ward: "Phường Chợ Quán", latitude: 10.7626, longitude: 106.6822 },
  { code: "ueh", name: "Đại học Kinh tế TP.HCM", campus: "Nguyễn Đình Chiểu", type: "dai_hoc", ward: "Phường Xuân Hòa", latitude: 10.7831, longitude: 106.6947 },
  { code: "hutech", name: "Trường Đại học Công nghệ TP.HCM", campus: "Điện Biên Phủ", type: "dai_hoc", ward: "Phường Thạnh Mỹ Tây", latitude: 10.8018, longitude: 106.7147 },
  { code: "iuh", name: "Trường Đại học Công nghiệp TP.HCM", campus: "Nguyễn Văn Bảo", type: "dai_hoc", ward: "Phường Hạnh Thông", latitude: 10.8221, longitude: 106.6868 },
  { code: "tdtu", name: "Trường Đại học Tôn Đức Thắng", campus: "Nguyễn Hữu Thọ", type: "dai_hoc", ward: "Phường Tân Hưng", latitude: 10.7327, longitude: 106.6997 },
  { code: "hcmute", name: "Trường Đại học Công nghệ Kỹ thuật TP.HCM", campus: "Võ Văn Ngân", type: "dai_hoc", ward: "Phường Thủ Đức", latitude: 10.8528, longitude: 106.7726 },
  { code: "uit", name: "Trường Đại học Công nghệ Thông tin", campus: "Linh Trung", type: "dai_hoc", ward: "Phường Linh Xuân", latitude: 10.87, longitude: 106.8031 },
];

async function query(body: string): Promise<OsmElement[]> {
  const response = await fetch(SOURCE, {
    method: "POST",
    headers: { "User-Agent": "school-sync/1.0" },
    body: new URLSearchParams({ data: `[out:json][timeout:90];${body}` }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error(`Overpass trả về mã ${response.status}. Chờ vài phút rồi chạy lại.`);
  return ((await response.json()) as { elements: OsmElement[] }).elements;
}

const elements = await query(`nwr[amenity~"^(university|college|school|kindergarten)$"][name](${BOX});out center tags;`);
const relations = await query(`relation[boundary=administrative][admin_level~"^[46]$"](${BOX});out geom;`);

const cities = relations.filter(({ tags }) => tags?.admin_level === "4" && tags.name === "Thành phố Hồ Chí Minh").map(toBoundary);
if (cities.length !== 1) throw new Error(`Tìm thấy ${cities.length} ranh giới TP.HCM, cần đúng 1.`);
const city = cities[0]!;
const wardNames = new Set(wards.map(({ name }) => name));
const boundaries = relations.filter(({ tags }) => tags?.admin_level === "6").map(toBoundary).filter(({ name }) => wardNames.has(name));

const found = elements.flatMap((element): School[] => {
  const { name, campus } = splitCampus(element.tags?.name ?? "");
  const type = schoolTypeOf(name);
  const latitude = element.lat ?? element.center?.lat;
  const longitude = element.lon ?? element.center?.lon;
  if (!type || latitude === undefined || longitude === undefined || !contains(city, latitude, longitude)) return [];
  const ward = boundaries.find((boundary) => contains(boundary, latitude, longitude))?.name;
  if (!ward) return [];
  const round = (value: number) => Number(value.toFixed(5));
  const street = element.tags?.["addr:street"]?.normalize("NFC").replace(/^Đường /, "") ?? null;
  return [{ code: `osm_${element.type[0]}${element.id}`, name, campus: campus ?? street, type, ward, latitude: round(latitude), longitude: round(longitude) }];
});

const isKnown = (school: School) =>
  school.type === "dai_hoc" && KNOWN.some((known) => distanceKm(known, school) < 0.6 && nameKey(school.name).startsWith(nameKey(known.name)));
const schools = [
  ...KNOWN,
  ...withoutDuplicates(found.filter((school) => !isKnown(school)).toSorted((a, b) => a.code.localeCompare(b.code))),
];
// Không ghi đè dữ liệu tốt bằng một phản hồi thiếu.
if (schools.length < 1000 || boundaries.length < 150) throw new Error(`Phản hồi không đầy đủ: ${schools.length} trường, ${boundaries.length} khu vực.`);

await writeFile(OUTPUT, `[\n${schools.map((school) => `  ${JSON.stringify(school)}`).join(",\n")}\n]\n`);
console.log(`Đã lưu ${schools.length} trường ở ${new Set(schools.map(({ ward }) => ward)).size} khu vực vào ${OUTPUT}.`);
