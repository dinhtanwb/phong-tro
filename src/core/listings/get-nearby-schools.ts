import { distanceKm, type Point } from "../geo";
import { shortSchoolName } from "../school-name";
import type { SchoolDirectory } from "./ports";
import { SCHOOL_TYPES } from "./types";

const MAX_KM = 10;

/** 3 trường đại học gần nhất và 1 trường gần nhất của mỗi cấp còn lại, tính theo đường chim bay. */
export function getNearbySchools(deps: { schools: SchoolDirectory }, from: Point) {
  const nearest = deps.schools
    .all()
    .map((school) => ({ ...school, name: shortSchoolName(school.name), distanceKm: distanceKm(from, school) }))
    .filter((school) => school.distanceKm <= MAX_KM)
    .toSorted((a, b) => a.distanceKm - b.distanceKm);
  return SCHOOL_TYPES.flatMap((type) => nearest.filter((school) => school.type === type).slice(0, type === "dai_hoc" ? 3 : 1));
}
