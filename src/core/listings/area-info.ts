import type { Point } from "../geo";
import type { SchoolDirectory, StreetDirectory, WardDirectory } from "./ports";

/** Chưa có ranh giới phường, nên lấy điểm giữa các trường trong phường để mở bản đồ gần đúng chỗ. */
function centerOf(points: Point[]): Point | null {
  if (points.length === 0) return null;
  const average = (key: keyof Point) => points.reduce((sum, point) => sum + point[key], 0) / points.length;
  return { latitude: average("latitude"), longitude: average("longitude") };
}

/** Thông tin giúp chủ trọ nhập địa chỉ sau khi chọn phường. null nếu không có phường này. */
export function areaInfo(deps: { wards: WardDirectory; streets: StreetDirectory; schools: SchoolDirectory }, ward: string) {
  if (!deps.wards.wardNames().includes(ward)) return null;
  return {
    streets: deps.streets.inWard(ward).toSorted((a, b) => a.localeCompare(b, "vi", { numeric: true })),
    center: centerOf(deps.schools.all().filter((school) => school.ward === ward)),
  };
}

export type AreaInfo = NonNullable<ReturnType<typeof areaInfo>>;
