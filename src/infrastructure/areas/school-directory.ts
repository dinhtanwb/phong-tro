import type { SchoolDirectory } from "../../core/listings/ports";
import type { School } from "../../core/listings/types";
import data from "./hcmc-schools.json";

const schools = data as School[];
const byCode = new Map(schools.map((school) => [school.code, school]));

/** Dữ liệu © OpenStreetMap, giấy phép ODbL. Cập nhật bằng `npm run schools:sync`. */
export function createSchoolDirectory(): SchoolDirectory {
  return { all: () => schools, find: (code) => byCode.get(code) ?? null };
}
