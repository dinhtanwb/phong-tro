import { withUniversity, type ListingFilters } from "./listing-filters";

type Located = { code: string; name: string; ward: string | null };

/** Các trường trong khu vực đang chọn, xếp nhóm theo khu vực. Chưa chọn khu vực thì lấy tất cả. */
export function universitiesByArea<T extends Located>(universities: T[], { area, university }: Pick<ListingFilters, "area" | "university">) {
  // Trường đang chọn luôn có mặt, kể cả khi URL ghép nó với một khu vực khác.
  const visible = universities.filter(({ code, ward }) => area === undefined || ward === area || code === university);
  return [...Map.groupBy(visible, ({ ward }) => ward)]
    .map(([ward, items]) => ({ ward, universities: items }))
    // Trường chưa rõ khu vực nằm cuối.
    .toSorted((a, b) => Number(a.ward === null) - Number(b.ward === null) || (a.ward ?? "").localeCompare(b.ward ?? "", "vi", { numeric: true }));
}

/** Đổi khu vực thì bỏ trường đang chọn nếu trường đó nằm ở khu vực khác. */
export function withArea(filters: ListingFilters, area: string | undefined, universities: Located[]): ListingFilters {
  const ward = universities.find(({ code }) => code === filters.university)?.ward;
  const keeps = area === undefined || ward === area;
  return { ...(keeps ? filters : withUniversity(filters, undefined)), area };
}
