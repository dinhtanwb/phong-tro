"use client";

import { createContext, useContext } from "react";
import {
  MIN_DESCRIPTION_LENGTH, MIN_TITLE_LENGTH, RANGES, type DraftErrorCode, type DraftErrorField, type DraftErrors,
} from "@/core/listings/draft-errors";
import { MIN_IMAGES } from "@/core/listings/images";
import { formatVnd } from "../../labels";

type Texts = Partial<Record<DraftErrorCode, string>>;

const count = (required: string, { min, max }: { min: number; max: number }, unit: string): Texts => ({
  required, invalid: "Chỉ nhập số nguyên.", too_low: `Ít nhất là ${min} ${unit}.`, too_high: `Nhiều nhất là ${max} ${unit}.`,
});
const money = (required: string, { min, max }: { min: number; max: number }): Texts => ({
  required, invalid: "Nhập đủ số tiền bằng đồng, ví dụ 3.500.000.",
  too_low: `Số tiền quá nhỏ, ít nhất là ${formatVnd(min)}. Bạn kiểm tra lại số 0.`, too_high: `Số tiền quá lớn, nhiều nhất là ${formatVnd(max)}. Bạn kiểm tra lại số 0.`,
});
const feeUnit: Texts = { required: "Chọn cách tính." };
const feeAmount = money("Nhập đơn giá.", RANGES.fee);

const texts: Partial<Record<DraftErrorField, Texts>> = {
  title: { required: "Bạn chưa nhập tiêu đề.", too_short: `Tiêu đề cần ít nhất ${MIN_TITLE_LENGTH} ký tự.` },
  roomType: { required: "Bạn chưa chọn loại phòng." },
  areaSqm: count("Bạn chưa nhập diện tích.", RANGES.areaSqm, "m²"),
  maxOccupants: count("Bạn chưa nhập số người.", RANGES.maxOccupants, "người"),
  bedrooms: count("Bạn chưa nhập số phòng ngủ.", RANGES.bedrooms, "phòng"),
  description: { required: "Bạn chưa viết mô tả.", too_short: `Mô tả cần ít nhất ${MIN_DESCRIPTION_LENGTH} ký tự.` },
  monthlyRent: money("Bạn chưa nhập giá thuê.", RANGES.monthlyRent),
  deposit: money("", RANGES.deposit),
  ward: { required: "Bạn chưa chọn phường, xã." },
  street: { required: "Bạn chưa nhập tên đường." },
  images: { too_few: `Cần ít nhất ${MIN_IMAGES} ảnh.` },
  location: { required: "Bạn chưa đặt ghim trên bản đồ.", invalid: "Ghim đang nằm ngoài TP.HCM." },
};

export function errorText(field: DraftErrorField, code: DraftErrorCode): string {
  const known = texts[field] ?? (field.endsWith("Unit") ? feeUnit : field.endsWith("Amount") ? feeAmount : {});
  return known[code] || "Bạn kiểm tra lại ô này.";
}

/** Các lỗi đang hiện, để từng ô tự lấy lỗi của mình. */
export const ShownErrors = createContext<DraftErrors>({});

export function useErrorText(field: DraftErrorField): string | undefined {
  const code = useContext(ShownErrors)[field];
  return code && errorText(field, code);
}
