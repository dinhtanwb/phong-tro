import { distanceKm, type Point } from "../geo";
import { shortSchoolName } from "../school-name";
import type { ListingRepository } from "./ports";

const MAX_KM = 10;
const MAX_ITEMS = 3;

/** Các trường gần nhất, tính theo đường chim bay. */
export async function getNearbyUniversities(deps: { listings: Pick<ListingRepository, "findUniversities"> }, from: Point) {
  const universities = await deps.listings.findUniversities();
  return universities
    .map(({ code, name, campus, ...point }) => ({ code, name: shortSchoolName(name), campus, distanceKm: distanceKm(from, point) }))
    .filter((university) => university.distanceKm <= MAX_KM)
    .toSorted((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, MAX_ITEMS);
}
