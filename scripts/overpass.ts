import wards from "../src/infrastructure/areas/hcmc-wards.json";
import { toBoundary, type OsmElement } from "./osm";

const SOURCE = "https://overpass-api.de/api/interpreter";
/** Khung bao trọn TP.HCM, gồm cả Côn Đảo. */
export const CITY_BOX = "8.50,106.30,11.55,107.70";

export async function query(body: string): Promise<OsmElement[]> {
  const response = await fetch(SOURCE, {
    method: "POST",
    headers: { "User-Agent": "map-data-sync/1.0" },
    body: new URLSearchParams({ data: `[out:json][timeout:90];${body}` }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error(`Overpass trả về mã ${response.status}. Chờ vài phút rồi chạy lại.`);
  const { elements, remark } = (await response.json()) as { elements: OsmElement[]; remark?: string };
  // Overpass vẫn trả mã 200 khi hết giờ giữa chừng.
  if (remark) throw new Error(`Overpass trả về dữ liệu thiếu: ${remark}`);
  return elements;
}

/** Ranh giới TP.HCM và các phường, xã, đặc khu. */
export async function loadBoundaries() {
  const relations = await query(`relation[boundary=administrative][admin_level~"^[46]$"](${CITY_BOX});out geom;`);
  const cities = relations.filter(({ tags }) => tags?.admin_level === "4" && tags.name === "Thành phố Hồ Chí Minh").map(toBoundary);
  if (cities.length !== 1) throw new Error(`Tìm thấy ${cities.length} ranh giới TP.HCM, cần đúng 1.`);
  const names = new Set(wards.map(({ name }) => name));
  const found = relations.filter(({ tags }) => tags?.admin_level === "6").map(toBoundary).filter(({ name }) => names.has(name));
  if (found.length < 150) throw new Error(`Chỉ có ranh giới của ${found.length} khu vực.`);
  return { city: cities[0]!, wards: found };
}
