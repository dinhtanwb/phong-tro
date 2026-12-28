export const ROOM_TYPES = ["room", "mini_apartment", "dorm_bed", "whole_house"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const LISTING_STATUSES = ["pending", "published", "rejected", "rented", "hidden"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export type ListingSummary = {
  id: string;
  title: string;
  roomType: RoomType;
  /** Đồng mỗi tháng, chưa gồm điện nước và phí khác. */
  monthlyRent: number;
  areaSqm: number;
  street: string;
  /** Phường, xã hiện hành (từ 7/2025). */
  ward: string;
  /** Tên khu vực quen dùng trước 7/2025, ví dụ "Quận 10". */
  legacyArea: string;
  isVerified: boolean;
  /** Khóa ảnh, không phải URL, để đổi nơi lưu ảnh mà không sửa dữ liệu. */
  coverImageKey: string | null;
};
