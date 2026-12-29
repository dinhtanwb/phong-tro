import type { ListingFilters } from "./listing-filters";
import { toCardData } from "./listing-card-data";
import type { ImageUrls, ListingRepository } from "./ports";

const SHOWN = 12;

/** Các phòng đầu tiên và khoảng giá ở một nơi, cho trang riêng của phường hoặc trường. `rent` là null khi chưa có phòng. */
export async function getPlaceListings(deps: { listings: ListingRepository; images: ImageUrls }, filters: ListingFilters) {
  const [total, rows, [cheapest], [dearest]] = await Promise.all([
    deps.listings.countPublished(filters),
    deps.listings.findPublished({ filters, limit: SHOWN, offset: 0 }),
    deps.listings.findPublished({ filters: { ...filters, sort: "gia_tang" }, limit: 1, offset: 0 }),
    deps.listings.findPublished({ filters: { ...filters, sort: "gia_giam" }, limit: 1, offset: 0 }),
  ]);
  return {
    total,
    items: rows.map((row) => toCardData(row, deps.images)),
    rent: cheapest && dearest ? { min: cheapest.monthlyRent, max: dearest.monthlyRent } : null,
  };
}

export type PlaceListings = Awaited<ReturnType<typeof getPlaceListings>>;
