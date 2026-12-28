import type { ListingFilters } from "./listing-filters";
import { SCHOOL_TYPES, type School } from "./types";

type Choice = Pick<ListingFilters, "area" | "street" | "school">;

/**
 * Có khu vực hoặc tên đường: mọi trường ở đó. Chưa có: chỉ đại học và cao đẳng, vì cả thành phố có gần 2.000 trường.
 * Trường đang chọn luôn có mặt, kể cả khi URL ghép nó với một khu vực hoặc đường khác.
 */
export function selectableSchools(schools: School[], { area, street, school }: Choice): School[] {
  const isWholeCity = area === undefined && street === undefined;
  return schools.filter(({ code, ward, streets, type }) => {
    if (code === school) return true;
    if (isWholeCity) return type === "dai_hoc" || type === "cao_dang";
    return (area === undefined || ward === area) && (street === undefined || streets.includes(street));
  });
}

export type SchoolGroup = { ward: string; type: School["type"] | null; schools: School[] };

/** Chưa chọn khu vực thì xếp nhóm theo khu vực, đã chọn thì theo cấp học. */
export function groupSchools(schools: School[], choice: Choice): SchoolGroup[] {
  const visible = selectableSchools(schools, choice);
  if (choice.area === undefined) {
    return [...Map.groupBy(visible, ({ ward }) => ward)]
      .map(([ward, items]) => ({ ward, type: null, schools: items }))
      .toSorted((a, b) => a.ward.localeCompare(b.ward, "vi", { numeric: true }));
  }
  const wards = [...new Set(visible.map(({ ward }) => ward))].toSorted((a, b) => Number(b === choice.area) - Number(a === choice.area));
  return wards.flatMap((ward) =>
    SCHOOL_TYPES.map((type) => ({ ward, type, schools: visible.filter((s) => s.ward === ward && s.type === type) })).filter((group) => group.schools.length > 0),
  );
}
