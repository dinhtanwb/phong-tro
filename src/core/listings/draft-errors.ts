import { draftPoint, type DraftTextField, type DraftValues } from "./draft";
import { FEE_TYPES, FEE_UNIT_CHOICES, FREE, type FeeType } from "./fees";
import { MIN_IMAGES } from "./images";
import { parseMoney } from "./parse-number";
import { ROOM_TYPES } from "./types";

export type DraftErrorCode = "required" | "invalid" | "too_short" | "too_few" | "too_low" | "too_high";
/** Vị trí ghim là một lỗi chung cho cả vĩ độ và kinh độ. */
export type DraftErrorField = Exclude<DraftTextField, "latitude" | "longitude"> | "location" | "images";
export type DraftErrors = Partial<Record<DraftErrorField, DraftErrorCode>>;

export const MIN_TITLE_LENGTH = 10;
export const MIN_DESCRIPTION_LENGTH = 30;
/** Giới hạn rộng, chỉ để bắt lỗi gõ thừa hoặc thiếu số 0. */
export const RANGES = {
  areaSqm: { min: 3, max: 1000 },
  bedrooms: { min: 1, max: 20 },
  maxOccupants: { min: 1, max: 50 },
  monthlyRent: { min: 100_000, max: 500_000_000 },
  deposit: { min: 0, max: 1_000_000_000 },
  fee: { min: 1, max: 10_000_000 },
} as const;

/** Phòng nào cũng dùng điện nước, nên phải ghi rõ. Các phí khác được để trống. */
const REQUIRED_FEES: readonly FeeType[] = ["electricity", "water"];

type Range = { min: number; max: number };

function rangeError(value: number | null, { min, max }: Range): DraftErrorCode | undefined {
  if (value === null) return "invalid";
  if (value < min) return "too_low";
  return value > max ? "too_high" : undefined;
}

const countError = (text: string, range: Range) => (text ? rangeError(/^\d{1,9}$/.test(text) ? Number(text) : null, range) : "required");
const lengthError = (text: string, min: number) => (!text ? "required" : text.length < min ? "too_short" : undefined);

/** Những chỗ phải sửa trước khi gửi duyệt. Chạy cả trên trình duyệt lẫn máy chủ. */
export function draftErrors(values: DraftValues, wards: readonly string[]): DraftErrors {
  const errors: { [Field in DraftErrorField]?: DraftErrorCode | undefined } = {
    title: lengthError(values.title, MIN_TITLE_LENGTH),
    roomType: ROOM_TYPES.some((type) => type === values.roomType) ? undefined : "required",
    areaSqm: countError(values.areaSqm, RANGES.areaSqm),
    maxOccupants: countError(values.maxOccupants, RANGES.maxOccupants),
    bedrooms: countError(values.bedrooms, RANGES.bedrooms),
    description: lengthError(values.description, MIN_DESCRIPTION_LENGTH),
    monthlyRent: values.monthlyRent ? rangeError(parseMoney(values.monthlyRent), RANGES.monthlyRent) : "required",
    deposit: values.deposit ? rangeError(parseMoney(values.deposit), RANGES.deposit) : undefined,
    ward: wards.includes(values.ward) ? undefined : "required",
    street: values.street ? undefined : "required",
    location: draftPoint(values) ? undefined : values.latitude ? "invalid" : "required",
    images: values.images.length < MIN_IMAGES ? "too_few" : undefined,
  };
  for (const type of FEE_TYPES) {
    const unit = values[`${type}Unit`];
    const amount = values[`${type}Amount`];
    if (unit === FREE) continue;
    if (FEE_UNIT_CHOICES[type].some((choice) => choice === unit)) errors[`${type}Amount`] = amount ? rangeError(parseMoney(amount), RANGES.fee) : "required";
    else if (unit || REQUIRED_FEES.includes(type)) errors[`${type}Unit`] = "required";
  }
  return Object.fromEntries(Object.entries(errors).filter(([, code]) => code !== undefined));
}
