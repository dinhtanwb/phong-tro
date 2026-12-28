import { toCardData } from "./listing-card-data";
import type { ImageUrls, ListingRepository } from "./ports";

const LIMIT = 6;

/** Các tin khác đang hiển thị của người đăng tin này. */
export async function getLandlordListings(deps: { listings: Pick<ListingRepository, "findBySameLandlord">; images: ImageUrls }, id: string) {
  return (await deps.listings.findBySameLandlord({ id, limit: LIMIT })).map((row) => toCardData(row, deps.images));
}
