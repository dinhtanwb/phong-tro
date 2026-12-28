import type { RoomType } from "@/core/listings/types";

export const roomTypeLabels: Record<RoomType, string> = {
  room: "Phòng trọ",
  mini_apartment: "Căn hộ mini",
  dorm_bed: "Giường ở ghép",
  whole_house: "Nhà nguyên căn",
};

const numberFormat = new Intl.NumberFormat("vi-VN");
export const formatVnd = (amount: number) => `${numberFormat.format(amount)} đ`;

// Máy chủ chạy theo giờ UTC, nên phải ghi rõ múi giờ Việt Nam.
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh",
});
export const formatDate = (date: Date) => dateFormat.format(date);
