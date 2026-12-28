import type { ImageUrls } from "./ports";
import type { ListingSummary } from "./types";

export type ListingCardData = Omit<ListingSummary, "coverImageKey"> & { coverImageUrl: string | null };

export function toCardData({ coverImageKey, ...listing }: ListingSummary, images: ImageUrls): ListingCardData {
  return { ...listing, coverImageUrl: coverImageKey ? images.toPublicUrl(coverImageKey) : null };
}
