import type { ListingRepository } from "./ports";
import { streetName } from "./streets";

const MAX_AREAS = 10;

const byTotal = (a: { name: string; total: number }, b: { name: string; total: number }) => b.total - a.total || a.name.localeCompare(b.name, "vi", { numeric: true });

function sum(rows: { name: string; total: number }[]) {
  const totals = new Map<string, number>();
  for (const { name, total } of rows) totals.set(name, (totals.get(name) ?? 0) + total);
  return [...totals].map(([name, total]) => ({ name, total })).toSorted(byTotal);
}

/** Các đường đang có phòng trong `ward`, và các khu vực khác có nhiều phòng nhất. */
export async function getBusyAreas(deps: { listings: ListingRepository }, ward: string) {
  const counts = await deps.listings.countPublishedByStreet();
  return {
    streets: sum(counts.filter((row) => row.ward === ward).map(({ street, total }) => ({ name: streetName(street), total }))),
    otherWards: sum(counts.filter((row) => row.ward !== ward).map((row) => ({ name: row.ward, total: row.total }))).slice(0, MAX_AREAS),
  };
}
