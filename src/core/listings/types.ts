import type { ListingFee } from "./fees";

export const ROOM_TYPES = ["room", "mini_apartment", "dorm_bed", "whole_house"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

/** "hidden" là chủ trọ tự ẩn và tự hiện lại được. "blocked" là admin ẩn vì vi phạm, chỉ admin khôi phục được. */
export const LISTING_STATUSES = ["pending", "published", "rejected", "rented", "hidden", "blocked"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const SCHOOL_TYPES = ["dai_hoc", "cao_dang", "thpt", "thcs", "tieu_hoc", "mam_non"] as const;
export type SchoolType = (typeof SCHOOL_TYPES)[number];

export type School = {
  code: string;
  name: string;
  /** Tên cơ sở hoặc tên đường, để phân biệt các trường cùng tên. */
  campus: string | null;
  type: SchoolType;
  /** Phường, xã, đặc khu hiện hành. */
  ward: string;
  /** Các đường sát khuôn viên trường, viết theo streetName. */
  streets: string[];
  latitude: number;
  longitude: number;
};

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
  /** Tên khu vực quen dùng trước 7/2025, ví dụ "Quận 10". Trống nếu chủ trọ không ghi. */
  legacyArea: string;
  /** null cả hai nếu chưa có vị trí: vị trí chỉ cập nhật sau khi tin được duyệt. */
  latitude: number | null;
  longitude: number | null;
  isVerified: boolean;
  createdAt: Date;
  /** Khoảng cách đường chim bay tới trường đang chọn. null nếu không chọn trường. */
  distanceKm: number | null;
  /** Khóa ảnh, không phải URL, để đổi nơi lưu ảnh mà không sửa dữ liệu. */
  coverImageKey: string | null;
};

/** Một dòng trong danh sách tin của chủ trọ. */
export type OwnListing = Pick<ListingSummary, "id" | "title" | "monthlyRent" | "street" | "ward" | "coverImageKey" | "createdAt"> & { status: ListingStatus; viewCount: number; hasLocation: boolean };

/** Một dòng trong danh sách tin chờ admin duyệt. */
export type PendingListing = Omit<OwnListing, "status" | "viewCount" | "hasLocation"> & { landlordName: string };

/** Một dòng trong danh sách mọi tin mà admin tìm được. */
export type ManagedListing = PendingListing & { status: ListingStatus };

/** Số liệu cho trang tổng quan của admin, không gồm dữ liệu mẫu. */
export type AdminOverview = {
  byStatus: Record<ListingStatus, number>;
  /** Lần gửi duyệt của tin chờ lâu nhất. null nếu không có tin nào chờ. */
  waitingSince: Date | null;
  published: { verified: number; withoutLocation: number };
  people: { renters: number; landlords: number };
};

/** Số việc trong một tuần, tính từ thứ hai theo giờ Việt Nam. */
export type WeekStats = {
  /** Ngày thứ hai, dạng 2026-03-09. */
  monday: string;
  /** Tin gửi lần đầu trong tuần, không tính tin đã xóa. */
  submitted: number;
  /** Số lần duyệt, từ chối, ẩn tin. */
  approved: number;
  rejected: number;
  blocked: number;
  /** Báo cáo người dùng gửi. */
  reported: number;
};

export type ListingDetail = Omit<ListingSummary, "coverImageKey" | "distanceKm"> & {
  description: string;
  /** Số nhà, hẻm. Trống nếu chủ trọ không ghi. */
  houseNumber: string;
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
  landlordPhoneVerified: boolean;
  /** Khóa ảnh theo thứ tự hiển thị. */
  imageKeys: string[];
  /** Tên tiện ích để hiển thị. */
  amenities: string[];
};
