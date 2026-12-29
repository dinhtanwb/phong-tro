import { toCardData, type ListingCardData } from "./listing-card-data";
import type { FavoriteStore, ImageUrls, ListingRepository } from "./ports";

export type GoneListing = {
  id: string;
  savedAt: Date;
  /** Có khi phòng đã cho thuê. Các trường hợp khác không nêu tiêu đề, vì tin có thể đang chứa nội dung chưa được duyệt. */
  rentedTitle: string | null;
};

/** Tin đã lưu, mới lưu trước. `gone` là các tin không còn hiển thị, để người lưu biết và bỏ đi. */
export async function getSavedListings(
  deps: { favorites: Pick<FavoriteStore, "list">; listings: Pick<ListingRepository, "findPublishedByIds">; images: ImageUrls },
  profileId: string,
): Promise<{ items: ListingCardData[]; gone: GoneListing[] }> {
  const saved = await deps.favorites.list(profileId);
  const rows = new Map((await deps.listings.findPublishedByIds(saved.map(({ id }) => id))).map((row) => [row.id, row]));
  return {
    items: saved.flatMap(({ id }) => {
      const row = rows.get(id);
      return row ? [toCardData(row, deps.images)] : [];
    }),
    gone: saved.filter(({ id }) => !rows.has(id)).map(({ id, savedAt, status, title }) => ({ id, savedAt, rentedTitle: status === "rented" ? title : null })),
  };
}
