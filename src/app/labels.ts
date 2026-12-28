import type { RoomType } from "@/core/listings/types";

export const roomTypeLabels: Record<RoomType, string> = {
  room: "Phòng trọ",
  mini_apartment: "Căn hộ mini",
  dorm_bed: "Giường ở ghép",
  whole_house: "Nhà nguyên căn",
};

const numberFormat = new Intl.NumberFormat("vi-VN");
export const formatVnd = (amount: number) => `${numberFormat.format(amount)} đ`;
