import { FEE_TYPES, type FeeType } from "./fees";

const FEE_FIELDS = FEE_TYPES.flatMap((type): (`${FeeType}Unit` | `${FeeType}Amount`)[] => [`${type}Unit`, `${type}Amount`]);

/** Các ô của tin đang viết. Lưu nguyên chữ người dùng gõ, kể cả khi còn thiếu hoặc sai, để viết tiếp sau. */
export const DRAFT_TEXT_FIELDS = [
  "title", "roomType", "areaSqm", "bedrooms", "maxOccupants", "description",
  "monthlyRent", "deposit", ...FEE_FIELDS,
  "ward", "street", "houseNumber", "legacyArea",
] as const;
export type DraftTextField = (typeof DRAFT_TEXT_FIELDS)[number];

export type DraftValues = Record<DraftTextField, string>;

export const MAX_TITLE_LENGTH = 100;
export const MAX_DESCRIPTION_LENGTH = 5000;
const MAX_LENGTH: Partial<Record<DraftTextField, number>> = { description: MAX_DESCRIPTION_LENGTH };
const DEFAULT_MAX_LENGTH = 200;

const cleanText = (value: unknown, max: number) =>
  typeof value === "string" ? value.normalize("NFC").replace(/\r\n?/g, "\n").trim().slice(0, max) : "";

/** Nhận dữ liệu từ form hoặc từ bản nháp cũ thiếu ô. Bỏ mọi thứ không thuộc danh sách ô ở trên. */
export function cleanDraft(raw: Record<string, unknown>): DraftValues {
  return Object.fromEntries(
    DRAFT_TEXT_FIELDS.map((field) => [field, cleanText(raw[field], MAX_LENGTH[field] ?? DEFAULT_MAX_LENGTH)]),
  ) as DraftValues;
}

export const EMPTY_DRAFT: DraftValues = { ...cleanDraft({}), bedrooms: "1" };
