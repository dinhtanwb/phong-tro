import type { WardDirectory } from "../../core/listings/ports";
import wards from "./hcmc-wards.json";

/** Dữ liệu lấy từ provinces.open-api.vn. Cập nhật bằng `npm run areas:sync`. */
export function createWardDirectory(): WardDirectory {
  return { wardNames: () => wards.map((ward) => ward.name) };
}
