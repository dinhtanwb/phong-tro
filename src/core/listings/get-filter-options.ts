import { shortSchoolName } from "../school-name";
import type { ListingRepository, WardDirectory } from "./ports";
import { isKitchenCode, KITCHEN_CODES } from "./types";

export type AreaOption = { name: string; total: number };

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "vi", { numeric: true });

/** Các lựa chọn cho bộ lọc, kèm số phòng đang hiển thị ở từng khu vực. */
export async function getFilterOptions(deps: { listings: ListingRepository; wards: WardDirectory }) {
  const [counts, amenities, universities] = await Promise.all([
    deps.listings.countPublishedByWard(),
    deps.listings.findAmenities(),
    deps.listings.findUniversities(),
  ]);
  const totals = new Map(counts.map(({ ward, total }) => [ward, total]));
  const areas: AreaOption[] = deps.wards.wardNames().map((name) => ({ name, total: totals.get(name) ?? 0 })).toSorted(byName);
  const isWard = (area: AreaOption) => area.name.startsWith("Phường ");

  return {
    areaGroups: [
      { label: "Phường", areas: areas.filter(isWard) },
      { label: "Xã, đặc khu", areas: areas.filter((area) => !isWard(area)) },
    ],
    universities: universities.map((u) => ({ ...u, name: shortSchoolName(u.name), ward: deps.wards.wardOfUniversity(u.code) })).toSorted(byName),
    kitchens: KITCHEN_CODES.flatMap((code) => {
      const name = amenities.find((amenity) => amenity.code === code)?.name;
      return name ? [{ code, name }] : [];
    }),
    amenities: amenities.filter(({ code }) => !isKitchenCode(code)).toSorted(byName),
  };
}

export type FilterOptions = Awaited<ReturnType<typeof getFilterOptions>>;
