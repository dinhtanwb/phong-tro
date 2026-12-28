import type { ImageUrls } from "./ports";
import type { ListingSummary } from "./types";

export type ListingCardData = Omit<ListingSummary, "coverImageKey" | "createdAt"> & {
  coverImageUrl: string | null;
  /** Đăng trong vòng 3 ngày. */
  isNew: boolean;
};

const NEW_FOR_MS = 3 * 24 * 60 * 60 * 1000;

export function toCardData(
  { coverImageKey, createdAt, ...listing }: ListingSummary, images: ImageUrls, now = new Date(),
): ListingCardData {
  return {
    ...listing,
    coverImageUrl: coverImageKey ? images.toPublicUrl(coverImageKey) : null,
    isNew: now.getTime() - createdAt.getTime() < NEW_FOR_MS,
  };
}
