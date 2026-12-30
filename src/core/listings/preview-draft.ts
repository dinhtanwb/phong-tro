import type { CurrentUser } from "../accounts/ports";
import { toContact } from "./contact";
import type { DraftValues } from "./draft";
import type { ListingDetailData } from "./get-listing-detail";
import { locationOf } from "./locate";
import type { AddressLocator, ImageUrls } from "./ports";
import { draftToListing } from "./submit-draft";

/** Dữ liệu để hiện bản nháp y như trang chi tiết thật. null nếu bản nháp chưa đủ thông tin. */
export function previewDraft(
  { images, places, wards, amenities }: { images: ImageUrls; places: AddressLocator; wards: readonly string[]; amenities: readonly { code: string; name: string }[] },
  owner: Pick<CurrentUser, "fullName" | "phone" | "phoneVerified">,
  id: string,
  values: DraftValues,
  now = new Date(),
): ListingDetailData | null {
  const listing = draftToListing(values, { wards, amenities: amenities.map(({ code }) => code) });
  if (!listing) return null;
  const { imageKeys, amenityCodes, ...rest } = listing;
  return {
    ...rest,
    ...locationOf(places, listing),
    id,
    isVerified: false,
    createdAt: now,
    updatedAt: now,
    imageUrls: imageKeys.map((key) => images.toPublicUrl(key)),
    amenities: amenities.filter(({ code }) => amenityCodes.includes(code)).map(({ name }) => name).toSorted((a, b) => a.localeCompare(b, "vi")),
    contact: toContact({ landlordName: owner.fullName, landlordPhone: owner.phone, landlordPhoneVerified: owner.phoneVerified, isSample: false }),
  };
}
