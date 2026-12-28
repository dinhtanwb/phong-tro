import type { StreetDirectory } from "../../core/listings/ports";
import data from "./hcmc-streets.json";

const byWard = new Map(Object.entries(data));

/** Dữ liệu © OpenStreetMap, giấy phép ODbL. Cập nhật bằng `npm run streets:sync`. */
export function createStreetDirectory(): StreetDirectory {
  return { inWard: (ward) => byWard.get(ward) ?? [] };
}
