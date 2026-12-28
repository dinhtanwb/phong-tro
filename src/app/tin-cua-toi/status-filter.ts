import { LISTING_STATUSES, type ListingStatus } from "@/core/listings/types";

/** Trạng thái đang lọc trên địa chỉ trang. undefined nếu không lọc hoặc giá trị lạ. */
export const parseStatus = (value: unknown): ListingStatus | undefined => LISTING_STATUSES.find((status) => status === value);

/** Các trạng thái đang có tin, kèm số tin, theo thứ tự cố định. */
export const countByStatus = (listings: readonly { status: ListingStatus }[]) =>
  LISTING_STATUSES.map((status) => ({ status, total: listings.filter((listing) => listing.status === status).length })).filter(({ total }) => total > 0);
