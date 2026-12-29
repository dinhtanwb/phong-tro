import type { PlaceListings } from "@/core/listings/get-place-listings";
import { formatMillion } from "./labels";

/** "Có 12 phòng, giá từ 1,8 triệu đến 6 triệu mỗi tháng." */
export function summaryOf({ total, rent }: Pick<PlaceListings, "total" | "rent">): string {
  if (!rent) return "Hiện chưa có phòng nào đang hiển thị ở đây.";
  const price = rent.min === rent.max ? `giá ${formatMillion(rent.min)}` : `giá từ ${formatMillion(rent.min)} đến ${formatMillion(rent.max)}`;
  return `Có ${total} phòng, ${price} mỗi tháng.`;
}
