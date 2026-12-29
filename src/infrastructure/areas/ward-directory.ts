import type { WardDirectory } from "../../core/listings/ports";
import wards from "./hcmc-wards.json";

const codes = new Map(wards.map(({ name, code }) => [name, code]));

/** Dữ liệu lấy từ provinces.open-api.vn. Cập nhật bằng `npm run areas:sync`. */
export function createWardDirectory(): WardDirectory {
  return { wardNames: () => wards.map((ward) => ward.name), codeOf: (name) => codes.get(name) ?? null };
}
