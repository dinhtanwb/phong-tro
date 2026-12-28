import { withSchool, type ListingFilters } from "./listing-filters";
import type { StreetOption } from "./streets";
import type { School } from "./types";

/** Đổi khu vực thì bỏ trường và tên đường đang chọn nếu chúng không thuộc khu vực mới. */
export function withArea(filters: ListingFilters, area: string | undefined, known: { schools: School[]; streets: StreetOption[] }): ListingFilters {
  if (area === undefined) return { ...filters, area };
  const keepsSchool = known.schools.some(({ code, ward }) => code === filters.school && ward === area);
  const keepsStreet = known.streets.some(({ name, ward }) => name === filters.street && ward === area);
  return { ...(keepsSchool ? filters : withSchool(filters, undefined)), area, street: keepsStreet ? filters.street : undefined };
}

/** Đổi tên đường thì bỏ trường đang chọn nếu trường đó không nằm trên đường mới. */
export function withStreet(filters: ListingFilters, street: string | undefined, known: { schools: School[] }): ListingFilters {
  const keepsSchool = street === undefined || known.schools.some(({ code, streets }) => code === filters.school && streets.includes(street));
  return { ...(keepsSchool ? filters : withSchool(filters, undefined)), street };
}
