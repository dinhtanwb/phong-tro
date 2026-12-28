import { toContact, type ListingContact } from "./contact";
import type { ImageUrls, ListingRepository } from "./ports";
import type { ListingDetail } from "./types";

export type ListingDetailData = Omit<ListingDetail, "imageKeys" | "isSample" | "landlordName" | "landlordPhone"> & {
  imageUrls: string[];
  contact: ListingContact;
};

/** Trả về null nếu tin không tồn tại hoặc không ở trạng thái đang hiển thị. */
export async function getListingDetail(
  deps: { listings: ListingRepository; images: ImageUrls },
  id: string,
): Promise<ListingDetailData | null> {
  const listing = await deps.listings.findPublishedById(id);
  if (!listing) return null;
  const { imageKeys, isSample, landlordName, landlordPhone, ...rest } = listing;
  return {
    ...rest,
    imageUrls: imageKeys.map((key) => deps.images.toPublicUrl(key)),
    contact: toContact({ isSample, landlordName, landlordPhone }),
  };
}
