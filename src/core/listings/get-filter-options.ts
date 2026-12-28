import { shortSchoolName } from "../school-name";
import type { ListingFilters } from "./listing-filters";
import type { ListingRepository, SchoolDirectory, StreetDirectory, WardDirectory } from "./ports";
import { selectableSchools } from "./schools-by-area";
import { streetName, type StreetOption } from "./streets";
import { isKitchenCode, KITCHEN_CODES } from "./types";

export type AreaOption = { name: string; total: number };

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "vi", { numeric: true });

/** Các lựa chọn cho bộ lọc, kèm số phòng đang hiển thị ở từng khu vực. */
export async function getFilterOptions(deps: { listings: ListingRepository; wards: WardDirectory; schools: SchoolDirectory; streets: StreetDirectory }, filters: ListingFilters) {
  const [counts, amenities] = await Promise.all([
    deps.listings.countPublishedByStreet(),
    deps.listings.findAmenities(),
  ]);
  const initial = new Set(selectableSchools(deps.schools.all(), {}));
  // Đã có khu vực thì gửi trường của cả khu vực, để đổi tên đường không phải chờ tải lại.
  const current = new Set(selectableSchools(deps.schools.all(), filters.area === undefined ? filters : { ...filters, street: undefined }));
  const totals = new Map<string, number>();
  const streets = new Map<string, StreetOption>();
  for (const { ward, street, total } of counts) {
    totals.set(ward, (totals.get(ward) ?? 0) + total);
    const name = streetName(street);
    const key = `${ward}|${name}`;
    streets.set(key, { ward, name, total: total + (streets.get(key)?.total ?? 0) });
  }
  if (filters.area !== undefined) {
    for (const name of deps.streets.inWard(filters.area)) {
      const key = `${filters.area}|${name}`;
      if (!streets.has(key)) streets.set(key, { ward: filters.area, name, total: 0 });
    }
  }
  const areas: AreaOption[] = deps.wards.wardNames().map((name) => ({ name, total: totals.get(name) ?? 0 })).toSorted(byName);
  const isWard = (area: AreaOption) => area.name.startsWith("Phường ");

  return {
    areaGroups: [
      { label: "Phường", areas: areas.filter(isWard) },
      { label: "Xã, đặc khu", areas: areas.filter((area) => !isWard(area)) },
    ],
    // Mọi đường đang có phòng, cộng các đường còn lại của khu vực đang chọn.
    streets: [...streets.values()].toSorted(byName),
    // Chỉ gửi các trường chọn được lúc này, không gửi cả danh sách xuống trình duyệt.
    schools: deps.schools
      .all()
      .filter((school) => initial.has(school) || current.has(school))
      .map((school) => ({ ...school, name: shortSchoolName(school.name) }))
      .toSorted(byName),
    /** Khu vực đã có đủ tên đường và trường mọi cấp học ở trên. */
    loadedArea: filters.area,
    loadedStreet: filters.street,
    kitchens: KITCHEN_CODES.flatMap((code) => {
      const name = amenities.find((amenity) => amenity.code === code)?.name;
      return name ? [{ code, name }] : [];
    }),
    amenities: amenities.filter(({ code }) => !isKitchenCode(code)).toSorted(byName),
  };
}

export type FilterOptions = Awaited<ReturnType<typeof getFilterOptions>>;
