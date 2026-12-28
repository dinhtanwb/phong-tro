import type { WardDirectory } from "../../core/listings/ports";
import wards from "./hcmc-wards.json";
import universityWards from "./university-wards.json";

const wardByUniversity = new Map(Object.entries(universityWards));

/**
 * Phường của trường: đối chiếu với OpenStreetMap ngày 28/12/2026, thêm trường mới thì thêm vào university-wards.json.
 * Dữ liệu phường, xã lấy từ provinces.open-api.vn. Cập nhật bằng `npm run areas:sync`.
 */
export function createWardDirectory(): WardDirectory {
  return {
    wardNames: () => wards.map((ward) => ward.name),
    wardOfUniversity: (code) => wardByUniversity.get(code) ?? null,
  };
}
