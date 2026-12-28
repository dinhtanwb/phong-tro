import { toCardData } from "./listing-card-data";
import type { ImageUrls, ListingRepository } from "./ports";
import type { ListingSummary } from "./types";

const LIMIT = 3;

/** Phòng có giá gần bằng, ưu tiên cùng phường rồi tới cùng loại phòng. */
export async function getSimilarListings(
  deps: { listings: ListingRepository; images: ImageUrls },
  { id, ward, roomType, monthlyRent }: Pick<ListingSummary, "id" | "ward" | "roomType" | "monthlyRent">,
) {
  const rows = await deps.listings.findSimilar({
    id, ward, roomType, monthlyRent,
    minRent: Math.round(monthlyRent * 0.7),
    maxRent: Math.round(monthlyRent * 1.3),
    limit: LIMIT,
  });
  return rows.map((row) => toCardData(row, deps.images));
}
