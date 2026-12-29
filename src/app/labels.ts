import type { UserRole } from "@/core/accounts/roles";
import type { FeeType, FeeUnit } from "@/core/listings/fees";
import type { ListingSort, ListingView } from "@/core/listings/listing-filters";
import type { ReportReason, ReportStatus } from "@/core/listings/reports";
import type { ListingStatus, RoomType, SchoolType } from "@/core/listings/types";

export const roomTypeLabels: Record<RoomType, string> = {
  room: "Phòng trọ",
  mini_apartment: "Căn hộ mini",
  dorm_bed: "Giường ở ghép",
  whole_house: "Nhà nguyên căn",
};

export const listingStatusLabels: Record<ListingStatus, string> = {
  pending: "Chờ duyệt",
  published: "Đang hiển thị",
  rejected: "Bị từ chối",
  rented: "Đã cho thuê",
  hidden: "Đã ẩn",
  blocked: "Bị ẩn do vi phạm",
};

export const reportReasonLabels: Record<ReportReason, string> = {
  wrong_price: "Sai giá",
  already_rented: "Đã hết phòng",
  fake_photos: "Ảnh không đúng với phòng",
  scam: "Nghi lừa đảo",
  other: "Lý do khác",
};

export const reportStatusLabels: Record<ReportStatus, string> = { open: "Đang chờ xem xét", resolved: "Đã xử lý", dismissed: "Không thấy vi phạm" };

export const feeLabels: Record<FeeType, string> = {
  electricity: "Điện",
  water: "Nước",
  parking: "Gửi xe",
  internet: "Internet",
  service: "Phí dịch vụ",
};

export const feeUnitLabels: Record<FeeUnit, string> = {
  per_kwh: "/kWh",
  per_m3: "/m³",
  per_person: "/người/tháng",
  per_vehicle: "/xe/tháng",
  per_month: "/tháng",
};

/** Dùng trong ô chọn cách tính phí, khi chưa có đơn giá đứng trước. */
export const feeUnitChoiceLabels: Record<FeeUnit, string> = {
  per_kwh: "Theo kWh",
  per_m3: "Theo m³",
  per_person: "Theo người, mỗi tháng",
  per_vehicle: "Theo xe, mỗi tháng",
  per_month: "Trọn gói mỗi tháng",
};

export const schoolTypeLabels: Record<SchoolType, string> = {
  dai_hoc: "Đại học, học viện",
  cao_dang: "Cao đẳng",
  thpt: "THPT",
  thcs: "THCS",
  tieu_hoc: "Tiểu học",
  mam_non: "Mầm non",
};

export const viewLabels: Record<ListingView, string> = { danh_sach: "Danh sách", ban_do: "Bản đồ" };

export const sortLabels: Record<ListingSort, string> = {
  gia_giam: "Giá giảm dần",
  gia_tang: "Giá tăng dần",
  moi_nhat: "Mới nhất",
  gan_truong: "Gần trường nhất",
};

const numberFormat = new Intl.NumberFormat("vi-VN");
export const formatNumber = (value: number) => numberFormat.format(value);
export const formatVnd = (amount: number) => `${formatNumber(amount)} đ`;

// Máy chủ chạy theo giờ UTC, nên phải ghi rõ múi giờ Việt Nam.
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh",
});
export const formatDate = (date: Date) => dateFormat.format(date);

const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh",
});
export const formatDateTime = (date: Date) => dateTimeFormat.format(date);

const millionFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
export const formatMillion = (amount: number) => `${millionFormat.format(amount / 1_000_000)} triệu`;

const kmFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
/** Dưới 1 km thì hiện mét, làm tròn 50 m, vì tọa độ không chính xác hơn mức đó. */
export const formatDistance = (km: number) =>
  km < 0.975 ? `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m` : `${kmFormat.format(km)} km`;

/** Tên cũ chỉ hiện khi chủ trọ có ghi. */
export const formatWard = ({ ward, legacyArea }: { ward: string; legacyArea: string }) => (legacyArea ? `${ward} (${legacyArea} cũ)` : ward);

export const formatSize = (size: number) => `${size} m²`;

export const userRoleLabels: Record<UserRole, string> = { renter: "Người thuê", landlord: "Chủ trọ", admin: "Quản trị" };
