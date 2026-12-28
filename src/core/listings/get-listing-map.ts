import { toCardData } from "./listing-card-data";
import type { ListingFilters } from "./listing-filters";
import type { ImageUrls, ListingRepository } from "./ports";

/** Nhiều hơn mức này thì bản đồ vừa chậm vừa khó đọc. */
export const MAP_LIMIT = 1000;

/** Mọi phòng khớp bộ lọc để đặt lên bản đồ, không chia trang. */
export async function getListingMap(deps: { listings: ListingRepository; images: ImageUrls }, filters: ListingFilters) {
  const rows = await deps.listings.findPublished({ filters, limit: MAP_LIMIT, offset: 0 });
  return rows.map((row) => toCardData(row, deps.images));
}
