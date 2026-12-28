import type { ListingFilters } from "./listing-filters";

export type StreetOption = { ward: string; name: string; total: number };
export type StreetGroup = { label: string; streets: StreetOption[] };

/** Bỏ chữ "Đường" ở đầu: "Đường Lý Thường Kiệt" thành "Lý Thường Kiệt". Giữ nguyên "Đường số 5" vì "số 5" không rõ nghĩa. */
export const streetName = (street: string) => street.normalize("NFC").trim().replace(/^đường\s+(?!số\s|\d)/iu, "");

/** Tên trong danh mục ứng với tên đã nhập, không phân biệt hoa thường và chữ "Đường" ở đầu. */
export function findStreet(streets: readonly string[], typed: string): string | undefined {
  const keyOf = (name: string) => name.normalize("NFC").trim().toLocaleLowerCase("vi").replace(/^đường\s+/u, "");
  const key = keyOf(typed);
  return streets.find((name) => keyOf(name) === key);
}

/** Chưa chọn khu vực: các đường đang có phòng, xếp theo khu vực. Đã chọn: mọi đường của khu vực đó, đường có phòng lên trước. */
export function groupStreets(streets: StreetOption[], { area }: Pick<ListingFilters, "area">): StreetGroup[] {
  if (area === undefined) {
    return [...Map.groupBy(streets.filter(({ total }) => total > 0), ({ ward }) => ward)]
      .map(([label, items]) => ({ label, streets: items }))
      .toSorted((a, b) => a.label.localeCompare(b.label, "vi", { numeric: true }));
  }
  const inArea = streets.filter(({ ward }) => ward === area);
  return [
    { label: "Đang có phòng", streets: inArea.filter(({ total }) => total > 0) },
    { label: "Chưa có phòng", streets: inArea.filter(({ total }) => total === 0) },
  ].filter((group) => group.streets.length > 0);
}
