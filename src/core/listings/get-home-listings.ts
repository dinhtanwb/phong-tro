import type { ImageUrls, ListingRepository } from "./ports";
import type { ListingSummary } from "./types";

const HOME_LIMIT = 12;

export type HomeListing = Omit<ListingSummary, "coverImageKey"> & { coverImageUrl: string | null };

export async function getHomeListings(deps: { listings: ListingRepository; images: ImageUrls }) {
  const [total, latest] = await Promise.all([
    deps.listings.countPublished(),
    deps.listings.findLatestPublished(HOME_LIMIT),
  ]);

  const items: HomeListing[] = latest.map(({ coverImageKey, ...listing }) => ({
    ...listing,
    coverImageUrl: coverImageKey ? deps.images.toPublicUrl(coverImageKey) : null,
  }));

  return { total, items };
}
