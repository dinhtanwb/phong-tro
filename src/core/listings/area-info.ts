import type { StreetDirectory, WardDirectory } from "./ports";

/** Thông tin giúp chủ trọ nhập địa chỉ sau khi chọn phường. null nếu không có phường này. */
export function areaInfo(deps: { wards: WardDirectory; streets: StreetDirectory }, ward: string) {
  if (!deps.wards.wardNames().includes(ward)) return null;
  return { streets: deps.streets.inWard(ward).toSorted((a, b) => a.localeCompare(b, "vi", { numeric: true })) };
}

export type AreaInfo = NonNullable<ReturnType<typeof areaInfo>>;
