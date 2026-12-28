import type { NewListing } from "../../core/listings/ports";
import type { Database } from "./client";
import { listingAmenities, listingFees, listingImages } from "./schema";

export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Ghi phí, ảnh và tiện ích của một tin chưa có các dòng này. */
export async function insertListingParts(tx: Transaction, listingId: string, { fees, imageKeys, amenityCodes }: Pick<NewListing, "fees" | "imageKeys" | "amenityCodes">) {
  if (fees.length) await tx.insert(listingFees).values(fees.map((fee) => ({ listingId, ...fee })));
  if (imageKeys.length) await tx.insert(listingImages).values(imageKeys.map((storageKey, position) => ({ listingId, storageKey, position })));
  if (amenityCodes.length) await tx.insert(listingAmenities).values(amenityCodes.map((amenityCode) => ({ listingId, amenityCode })));
}
