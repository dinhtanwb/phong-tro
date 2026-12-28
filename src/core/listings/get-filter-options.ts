import { shortSchoolName } from "../school-name";
import type { ListingFilters } from "./listing-filters";
import type { ListingRepository, SchoolDirectory, WardDirectory } from "./ports";
import { selectableSchools } from "./schools-by-area";
import { streetName, type StreetOption } from "./streets";
import { isKitchenCode, KITCHEN_CODES } from "./types";

export type AreaOption = { name: string; total: number };

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "vi", { numeric: true });

/** Các lựa chọn cho bộ lọc, kèm số phòng đang hiển thị ở từng khu vực. */
export async function getFilterOptions(deps: { listings: ListingRepository; wards: WardDirectory; schools: SchoolDirectory }, filters: ListingFilters) {
  const [counts, amenities] = await Promise.all([
    deps.listings.countPublishedByStreet(),
    deps.listings.findAmenities(),
  ]);
  const initial = new Set(selectableSchools(deps.schools.all(), {}));
  const current = new Set(selectableSchools(deps.schools.all(), filters));
  const totals = new Map<string, number>();
  const streets = new Map<string, StreetOption>();
  for (const { ward, street, total } of counts) {
    totals.set(ward, (totals.get(ward) ?? 0) + total);
    const name = streetName(street);
    const key = `${ward}|${name}`;
    streets.set(key, { ward, name, total: total + (streets.get(key)?.total ?? 0) });
  }
  const areas: AreaOption[] = deps.wards.wardNames().map((name) => ({ name, total: totals.get(name) ?? 0 })).toSorted(byName);
  const isWard = (area: AreaOption) => area.name.startsWith("Phường ");

  return {
    areaGroups: [
      { label: "Phường", areas: areas.filter(isWard) },
      { label: "Xã, đặc khu", areas: areas.filter((area) => !isWard(area)) },
    ],
    streets: [...streets.values()].toSorted(byName),
    // Chỉ gửi các trường chọn được lúc này, không gửi cả danh sách xuống trình duyệt.
    schools: deps.schools
      .all()
      .filter((school) => initial.has(school) || current.has(school))
      .map((school) => ({ ...school, name: shortSchoolName(school.name) }))
      .toSorted(byName),
    /** Khu vực mà danh sách trường ở trên đã có đủ mọi cấp học. */
    schoolsArea: filters.area,
    kitchens: KITCHEN_CODES.flatMap((code) => {
      const name = amenities.find((amenity) => amenity.code === code)?.name;
      return name ? [{ code, name }] : [];
    }),
    amenities: amenities.filter(({ code }) => !isKitchenCode(code)).toSorted(byName),
  };
}

export type FilterOptions = Awaited<ReturnType<typeof getFilterOptions>>;
