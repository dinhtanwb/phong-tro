import { toCardData, type ListingCardData } from "./listing-card-data";
import { changeOf, countChanges, type SavedChange } from "./saved-changes";
import type { FavoriteStore, ImageUrls, ListingRepository } from "./ports";

export type GoneListing = {
  id: string;
  savedAt: Date;
  /** Có khi phòng đã cho thuê. Các trường hợp khác không nêu tiêu đề, vì tin có thể đang chứa nội dung chưa được duyệt. */
  rentedTitle: string | null;
  isNews: boolean;
  note: string;
};

export type SavedCard = ListingCardData & { change: SavedChange | null; note: string };

/** Tin đã lưu, mới lưu trước. `gone` là các tin không còn hiển thị, để người lưu biết và bỏ đi. */
export async function getSavedListings(
  deps: { favorites: Pick<FavoriteStore, "list">; listings: Pick<ListingRepository, "findPublishedByIds">; images: ImageUrls },
  profileId: string,
): Promise<{ items: SavedCard[]; gone: GoneListing[]; changes: number }> {
  const saved = await deps.favorites.list(profileId);
  const rows = new Map((await deps.listings.findPublishedByIds(saved.map(({ id }) => id))).map((row) => [row.id, row]));
  return {
    changes: countChanges(saved),
    items: saved.flatMap((item) => {
      const row = rows.get(item.id);
      return row ? [{ ...toCardData(row, deps.images), change: changeOf(item), note: item.note }] : [];
    }),
    gone: saved.filter(({ id }) => !rows.has(id)).map((item) => ({ id: item.id, savedAt: item.savedAt, rentedTitle: item.status === "rented" ? item.title : null, isNews: changeOf(item) !== null, note: item.note })),
  };
}
