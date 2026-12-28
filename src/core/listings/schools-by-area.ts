import { withSchool, type ListingFilters } from "./listing-filters";
import { SCHOOL_TYPES, type School } from "./types";

type Choice = Pick<ListingFilters, "area" | "school">;

/**
 * Có khu vực: mọi trường trong khu vực đó. Chưa có: chỉ đại học và cao đẳng, vì cả thành phố có gần 2.000 trường.
 * Trường đang chọn luôn có mặt, kể cả khi URL ghép nó với một khu vực khác.
 */
export const selectableSchools = (schools: School[], { area, school }: Choice) =>
  schools.filter(({ code, ward, type }) => code === school || (area === undefined ? type === "dai_hoc" || type === "cao_dang" : ward === area));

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

/** Đổi khu vực thì bỏ trường đang chọn nếu trường đó nằm ở khu vực khác. */
export function withArea(filters: ListingFilters, area: string | undefined, schools: School[]): ListingFilters {
  const ward = schools.find(({ code }) => code === filters.school)?.ward;
  const keeps = area === undefined || ward === area;
  return { ...(keeps ? filters : withSchool(filters, undefined)), area };
}
