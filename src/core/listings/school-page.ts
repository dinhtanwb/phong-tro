import { distanceKm, pointOf } from "../geo";
import { shortSchoolName } from "../school-name";
import { NO_FILTERS } from "./listing-filters";
import type { IndexableListing, SchoolDirectory } from "./ports";
import { SCHOOL_TYPES, type School } from "./types";

export const schoolPath = (code: string) => `/truong/${encodeURIComponent(code)}`;

/** Kèm tên cơ sở, vì nhiều trường có vài cơ sở hoặc trùng tên nhau. */
export const schoolLabel = ({ name, campus }: Pick<School, "name" | "campus">) => (campus ? `${shortSchoolName(name)} (${campus})` : shortSchoolName(name));

/** Các trường trong phường, đại học trước, rồi theo tên. */
export const schoolsInWard = (schools: SchoolDirectory, ward: string): School[] =>
  schools
    .all()
    .filter((school) => school.ward === ward)
    .toSorted((a, b) => SCHOOL_TYPES.indexOf(a.type) - SCHOOL_TYPES.indexOf(b.type) || schoolLabel(a).localeCompare(schoolLabel(b), "vi", { numeric: true }));

/** Các trường có ít nhất một phòng trong bán kính mặc định, tức là trang của trường đó không trống. */
export function schoolsWithListings(schools: SchoolDirectory, listings: Pick<IndexableListing, "latitude" | "longitude">[]): School[] {
  const points = listings.flatMap((listing) => pointOf(listing) ?? []);
  return schools.all().filter((school) => points.some((point) => distanceKm(point, school) <= NO_FILTERS.radiusKm));
}
