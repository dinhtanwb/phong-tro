import { toCardData } from "./listing-card-data";
import type { ImageUrls, ListingRepository } from "./ports";

export const MAX_IDS = 6;

/** Giữ thứ tự của ids. Tin đã thuê hoặc không còn hiển thị thì bỏ qua. */
export async function getListingsByIds(deps: { listings: ListingRepository; images: ImageUrls }, ids: string[]) {
  const wanted = [...new Set(ids)].slice(0, MAX_IDS);
  if (wanted.length === 0) return [];
  const rows = new Map((await deps.listings.findPublishedByIds(wanted)).map((row) => [row.id, row]));
  return wanted.flatMap((id) => {
    const row = rows.get(id);
    return row ? [toCardData(row, deps.images)] : [];
  });
}
