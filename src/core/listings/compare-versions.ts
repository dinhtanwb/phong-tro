import { FEE_TYPES, type FeeType, type ListingFee } from "./fees";
import { streetName } from "./streets";
import type { ListingDetail } from "./types";

/** Các ô chỉ có một giá trị, theo thứ tự hiện cho admin. */
export const SINGLE_FIELDS = [
  "title", "monthlyRent", "deposit", "houseNumber", "street", "ward", "legacyArea", "roomType", "areaSqm", "bedrooms", "maxOccupants", "description", "houseRules",
] as const satisfies readonly (keyof ListingDetail)[];
export type SingleField = (typeof SINGLE_FIELDS)[number];

/** Phần nội dung chủ trọ viết, dùng để so hai bản của một tin. */
export type ListingContent = Pick<ListingDetail, SingleField | "fees" | "imageKeys" | "amenities">;

/** Bản trước lần sửa gần nhất đã qua tay admin. `rejectionReason` có khi bản đó bị từ chối. */
export type PreviousVersion = { content: ListingContent; rejectionReason: string | null };

export const contentOf = (detail: ListingDetail): ListingContent => {
  const { title, monthlyRent, deposit, houseNumber, street, ward, legacyArea, roomType, areaSqm, bedrooms, maxOccupants, description, houseRules, fees, imageKeys, amenities } = detail;
  return { title, monthlyRent, deposit, houseNumber, street, ward, legacyArea, roomType, areaSqm, bedrooms, maxOccupants, description, houseRules, fees, imageKeys, amenities };
};

const notIn = (items: readonly string[], others: readonly string[]) => items.filter((item) => !others.includes(item));

export function compareVersions(before: ListingContent, after: ListingContent) {
  // Tin cũ có thể lưu kèm chữ "Đường" ở đầu, form bỏ chữ này nhưng địa chỉ vẫn là một.
  const old = { ...before, street: streetName(before.street) };
  const feeOf = ({ fees }: ListingContent, type: FeeType): ListingFee | null => fees.find((fee) => fee.type === type) ?? null;
  const images = { added: notIn(after.imageKeys, before.imageKeys), removed: notIn(before.imageKeys, after.imageKeys).length };
  const result = {
    fields: SINGLE_FIELDS.filter((field) => old[field] !== { ...after, street: streetName(after.street) }[field]),
    fees: FEE_TYPES.map((type) => ({ type, before: feeOf(before, type), after: feeOf(after, type) }))
      .filter((fee) => fee.before?.amount !== fee.after?.amount || fee.before?.unit !== fee.after?.unit),
    amenities: { added: notIn(after.amenities, before.amenities), removed: notIn(before.amenities, after.amenities) },
    images: { ...images, isReordered: images.added.length + images.removed === 0 && before.imageKeys.join() !== after.imageKeys.join() },
  };
  const isSame = result.fields.length + result.fees.length + result.amenities.added.length + result.amenities.removed.length + images.added.length + images.removed === 0 && !result.images.isReordered;
  return { ...result, isSame };
}

/** Tách phần giống nhau ở đầu và cuối, theo từng từ, để tô đậm đúng chỗ đã sửa trong đoạn văn dài. */
export function splitChange(before: string, after: string): { start: string; removed: string; added: string; end: string } {
  const [a, b] = [before.split(/(\s+)/), after.split(/(\s+)/)];
  const shortest = Math.min(a.length, b.length);
  let start = 0;
  while (start < shortest && a[start] === b[start]) start++;
  let end = 0;
  while (end < shortest - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return {
    start: a.slice(0, start).join(""), removed: a.slice(start, a.length - end).join(""), added: b.slice(start, b.length - end).join(""), end: a.slice(a.length - end).join(""),
  };
}
