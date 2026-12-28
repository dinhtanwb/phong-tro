import type { Point } from "../geo";
import { isImageKey, MAX_IMAGES } from "./images";
import { FEE_TYPES, type FeeType } from "./fees";

const FEE_FIELDS = FEE_TYPES.flatMap((type): (`${FeeType}Unit` | `${FeeType}Amount`)[] => [`${type}Unit`, `${type}Amount`]);

/** Các ô của tin đang viết. Lưu nguyên chữ người dùng gõ, kể cả khi còn thiếu hoặc sai, để viết tiếp sau. */
export const DRAFT_TEXT_FIELDS = [
  "title", "roomType", "areaSqm", "bedrooms", "maxOccupants", "description",
  "monthlyRent", "deposit", ...FEE_FIELDS,
  "ward", "street", "houseNumber", "legacyArea", "latitude", "longitude", "houseRules",
] as const;
export type DraftTextField = (typeof DRAFT_TEXT_FIELDS)[number];

export type DraftValues = Record<DraftTextField, string> & {
  /** Mã tiện ích và kiểu bếp, chung một danh sách như trong dữ liệu. */
  amenities: string[];
  /** Khóa ảnh theo thứ tự hiển thị, ảnh đầu là ảnh bìa. */
  images: string[];
};

export const MAX_TITLE_LENGTH = 100;
export const MAX_DESCRIPTION_LENGTH = 5000;
export const MAX_RULES_LENGTH = 2000;
const MAX_LENGTH: Partial<Record<DraftTextField, number>> = { description: MAX_DESCRIPTION_LENGTH, houseRules: MAX_RULES_LENGTH };
const DEFAULT_MAX_LENGTH = 200;

const cleanText = (value: unknown, max: number) =>
  typeof value === "string" ? value.normalize("NFC").replace(/\r\n?/g, "\n").trim().slice(0, max) : "";

/** Bỏ giá trị trống, trùng hoặc không phải chữ. */
const cleanList = (value: unknown) =>
  Array.isArray(value) ? [...new Set(value.map((item) => cleanText(item, DEFAULT_MAX_LENGTH)).filter(Boolean))] : [];

/** Nhận dữ liệu từ form hoặc từ bản nháp cũ thiếu ô. Bỏ mọi thứ không thuộc danh sách ô ở trên. */
export function cleanDraft(raw: Record<string, unknown>): DraftValues {
  const texts = Object.fromEntries(
    DRAFT_TEXT_FIELDS.map((field) => [field, cleanText(raw[field], MAX_LENGTH[field] ?? DEFAULT_MAX_LENGTH)]),
  ) as Record<DraftTextField, string>;
  // Mỗi dòng là một nội quy, nên bỏ dòng trống.
  texts.houseRules = texts.houseRules.split("\n").map((line) => line.trim()).filter(Boolean).join("\n");
  return { ...texts, amenities: cleanList(raw.amenities).slice(0, 50), images: cleanList(raw.images).filter(isImageKey).slice(0, MAX_IMAGES) };
}

export const EMPTY_DRAFT: DraftValues = { ...cleanDraft({}), bedrooms: "1" };

/** Khung bao quanh TP.HCM hiện hành, gồm cả Bình Dương, Vũng Tàu cũ và Côn Đảo. */
const BOUNDS = { south: 8.5, north: 11.6, west: 106.2, east: 107.7 };

/** Vị trí đã ghim. null nếu chưa ghim hoặc ghim ngoài TP.HCM. */
export function draftPoint(values: Pick<DraftValues, "latitude" | "longitude">): Point | null {
  if (!values.latitude || !values.longitude) return null;
  const latitude = Number(values.latitude);
  const longitude = Number(values.longitude);
  const isInside = latitude >= BOUNDS.south && latitude <= BOUNDS.north && longitude >= BOUNDS.west && longitude <= BOUNDS.east;
  return isInside ? { latitude, longitude } : null;
}
