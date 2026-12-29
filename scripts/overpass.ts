import wards from "../src/infrastructure/areas/hcmc-wards.json";
import { contains, gapBoundary, toBoundary, type OsmElement } from "./osm";
import { cleanStreet } from "./osm-streets";
import type { StreetLine } from "./school-streets";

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

/** Bản đồ chưa có ranh giới xã này (gộp từ Hưng Long, Qui Đức, Đa Phước), nên suy ra từ các khu vực xung quanh. */
const UNMAPPED = { name: "Xã Hưng Long", box: { south: 10.6, west: 106.58, north: 10.71, east: 106.71 }, inside: { latitude: 10.66, longitude: 106.65 } };

/** Ranh giới TP.HCM và các phường, xã, đặc khu. */
export async function loadBoundaries() {
  const relations = await query(`relation[boundary=administrative][admin_level~"^[46]$"](${CITY_BOX});out geom;`);
  const cities = relations.filter(({ tags }) => tags?.admin_level === "4" && tags.name === "Thành phố Hồ Chí Minh").map(toBoundary);
  if (cities.length !== 1) throw new Error(`Tìm thấy ${cities.length} ranh giới TP.HCM, cần đúng 1.`);
  const names = new Set(wards.map(({ name }) => name));
  const found = relations.filter(({ tags }) => tags?.admin_level === "6").map(toBoundary).filter(({ name }) => names.has(name));
  if (found.length < 150) throw new Error(`Chỉ có ranh giới của ${found.length} khu vực.`);
  if (!found.some(({ name }) => name === UNMAPPED.name)) {
    const gap = gapBoundary(UNMAPPED.name, [cities[0]!, ...found], UNMAPPED.box);
    if (!contains(gap, UNMAPPED.inside.latitude, UNMAPPED.inside.longitude)) throw new Error(`Không suy ra được ranh giới ${UNMAPPED.name}.`);
    found.push(gap);
  }
  return { city: cities[0]!, wards: found };
}

const NOT_FOR_LIVING = /^(?:construction|propos|motorway|footway|path|steps|cycleway|track|rest_area)|_link$/;

/** Mọi đoạn đường có tên ở TP.HCM. Một đường gồm nhiều đoạn. */
export async function loadStreets(): Promise<StreetLine[]> {
  const ways = await query('area["name"="Thành phố Hồ Chí Minh"][admin_level=4]->.city;way[highway][name](area.city);out tags geom;');
  return ways.flatMap(({ tags = {}, geometry = [] }) => {
    const name = NOT_FOR_LIVING.test(tags.highway ?? "") ? null : cleanStreet(tags.name ?? "", tags.bridge !== undefined);
    return name ? [{ name, line: geometry }] : [];
  });
}

export type House = { number: string; street: string; lat: number; lon: number };

/** Mọi số nhà có tên đường ở TP.HCM. */
export async function loadHouses(): Promise<House[]> {
  const found = await query('area["name"="Thành phố Hồ Chí Minh"][admin_level=4]->.city;nwr["addr:housenumber"]["addr:street"](area.city);out tags center;');
  return found.flatMap(({ tags = {}, lat, lon, center }) => {
    const at = center ?? (lat !== undefined && lon !== undefined ? { lat, lon } : null);
    return at ? [{ number: tags["addr:housenumber"]!, street: tags["addr:street"]!, ...at }] : [];
  });
}
