import { toContact, type ListingContact } from "./contact";
import type { ImageUrls, ListingRepository } from "./ports";
import type { ListingDetail } from "./types";

export type ListingDetailData = Omit<ListingDetail, "imageKeys" | "isSample" | "landlordName" | "landlordPhone" | "landlordPhoneVerified"> & {
  imageUrls: string[];
  contact: ListingContact;
};

export const toDetailData = ({ imageKeys, isSample, landlordName, landlordPhone, landlordPhoneVerified, ...rest }: ListingDetail, images: ImageUrls): ListingDetailData => ({
  ...rest,
  imageUrls: imageKeys.map((key) => images.toPublicUrl(key)),
  contact: toContact({ isSample, landlordName, landlordPhone, landlordPhoneVerified }),
});

/** Trả về null nếu tin không tồn tại hoặc không ở trạng thái đang hiển thị. */
export async function getListingDetail(
  deps: { listings: ListingRepository; images: ImageUrls },
  id: string,
): Promise<ListingDetailData | null> {
  const listing = await deps.listings.findPublishedById(id);
  return listing && toDetailData(listing, deps.images);
}
