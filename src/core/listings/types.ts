import type { ListingFee } from "./fees";

export const ROOM_TYPES = ["room", "mini_apartment", "dorm_bed", "whole_house"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const LISTING_STATUSES = ["pending", "published", "rejected", "rented", "hidden"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export type University = { code: string; name: string; campus: string; latitude: number; longitude: number };

/** Các kiểu bếp, lưu chung bảng với tiện ích. Một phòng có thể có nhiều kiểu, ví dụ bếp riêng và tách phòng ngủ. */
export const KITCHEN_CODES = ["kitchen_split", "kitchen_shared", "kitchen_private", "kitchen_apart"] as const;
export type KitchenCode = (typeof KITCHEN_CODES)[number];
export const isKitchenCode = (code: string): code is KitchenCode => (KITCHEN_CODES as readonly string[]).includes(code);

export type ListingSummary = {
  id: string;
  title: string;
  roomType: RoomType;
  /** Đồng mỗi tháng, chưa gồm điện nước và phí khác. */
  monthlyRent: number;
  areaSqm: number;
  /** Ít nhất là 1. Phòng trọ và giường ở ghép tính là 1 phòng ngủ. */
  bedrooms: number;
  street: string;
  /** Phường, xã hiện hành (từ 7/2025). */
  ward: string;
  /** Tên khu vực quen dùng trước 7/2025, ví dụ "Quận 10". */
  legacyArea: string;
  latitude: number;
  longitude: number;
  isVerified: boolean;
  createdAt: Date;
  /** Khoảng cách đường chim bay tới trường đang chọn. null nếu không chọn trường. */
  distanceKm: number | null;
  /** Khóa ảnh, không phải URL, để đổi nơi lưu ảnh mà không sửa dữ liệu. */
  coverImageKey: string | null;
};

export type ListingDetail = Omit<ListingSummary, "coverImageKey" | "distanceKm"> & {
  description: string;
  /** Mỗi dòng là một nội quy. Trống nếu chủ trọ chưa ghi. */
  houseRules: string;
  deposit: number;
  maxOccupants: number;
  updatedAt: Date;
  /** Theo thứ tự của FEE_TYPES. Loại nào không có trong danh sách nghĩa là chủ trọ chưa ghi. */
  fees: ListingFee[];
  isSample: boolean;
  landlordName: string;
  landlordPhone: string | null;
  /** Khóa ảnh theo thứ tự hiển thị. */
  imageKeys: string[];
  /** Tên tiện ích để hiển thị. */
  amenities: string[];
};
