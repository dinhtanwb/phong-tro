import type { ReviewStore } from "./ports";
import type { ListingDetail } from "./types";

/** Phòng cùng loại, diện tích chênh không quá 30% thì mới so giá được. */
const AREA_SPREAD = 0.3;
/** Ít tin hơn mức này thì giá ở giữa chưa nói lên điều gì. */
export const MIN_COMPARABLES = 5;
/** Chạy thử trên 540 tin mẫu thì hai mức này báo khoảng 2% số tin. */
const TOO_LOW = 0.5;
const TOO_HIGH = 2;

/** `median` là giá ở giữa: một nửa số tin rẻ hơn, một nửa đắt hơn. `samples` là số phòng minh họa trong `total`. */
export type RentGroup = { total: number; samples: number; median: number };
export type RentCheck = RentGroup & { verdict: "low" | "high" | "normal"; scope: "ward" | "city" };

/** So giá thuê với các tin đang hiển thị: trong cùng phường nếu đủ tin, không thì cả thành phố. null nếu chưa đủ tin để so. */
export async function checkRent(
  reviews: Pick<ReviewStore, "comparableRents">,
  { id, roomType, ward, areaSqm, monthlyRent }: Pick<ListingDetail, "id" | "roomType" | "ward" | "areaSqm" | "monthlyRent">,
): Promise<RentCheck | null> {
  // Diện tích luôn là số nguyên, nên làm tròn vào trong khoảng.
  const [minArea, maxArea] = [Math.ceil(areaSqm * (1 - AREA_SPREAD)), Math.floor(areaSqm * (1 + AREA_SPREAD))];
  const groups = await reviews.comparableRents({ exceptId: id, roomType, ward, minArea, maxArea });
  const scope = (["ward", "city"] as const).find((name) => groups[name].total >= MIN_COMPARABLES);
  if (!scope) return null;
  const ratio = monthlyRent / groups[scope].median;
  return { ...groups[scope], scope, verdict: ratio < TOO_LOW ? "low" : ratio > TOO_HIGH ? "high" : "normal" };
}
