import type { Metadata } from "next";
import type { ListingDetailData } from "@/core/listings/get-listing-detail";
import { formatSize, formatVnd, formatWard, roomTypeLabels } from "../../labels";
import { pageMetadata } from "../../share-metadata";

/** Giá đứng đầu mô tả, vì khung xem trước trên Zalo chỉ hiện một, hai dòng. */
export const listingMetadata = (listing: ListingDetailData): Metadata =>
  pageMetadata({
    title: listing.title,
    description: `${formatVnd(listing.monthlyRent)}/tháng, ${roomTypeLabels[listing.roomType].toLocaleLowerCase("vi")} ${formatSize(listing.areaSqm)}, ${listing.street}, ${formatWard(listing)}.`,
    path: `/phong/${listing.id}`,
    imageUrls: listing.imageUrls,
  });
