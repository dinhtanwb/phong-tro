import { expect, test } from "vitest";
import { errorText } from "@/app/tin-cua-toi/dang-tin/error-texts";
import { cleanDraft, EMPTY_DRAFT } from "@/core/listings/draft";
import { newImageKey } from "@/core/listings/images";
import { draftErrors, type DraftErrorField } from "@/core/listings/draft-errors";

const wards = ["Phường A"];
const complete = {
  title: "Phòng có gác gần trường", roomType: "room", areaSqm: "20", bedrooms: "1", maxOccupants: "2",
  description: "Phòng thoáng, có cửa sổ, gần chợ và trạm xe buýt.", monthlyRent: "3.500.000", deposit: "",
  electricityUnit: "per_kwh", electricityAmount: "3.500", waterUnit: "mien_phi",
  ward: "Phường A", street: "Lý Thường Kiệt", latitude: "10.7722", longitude: "106.6577",
  images: [1, 2, 3].map(() => newImageKey("11111111-1111-4111-8111-111111111111", "image/jpeg")),
};
const check = (change: Record<string, unknown> = {}) => draftErrors(cleanDraft({ ...complete, ...change }), wards);

test("tin đủ thông tin thì không có lỗi", () => {
  expect(check()).toEqual({});
});

test("tin trống báo mọi ô bắt buộc cùng lúc", () => {
  const errors = draftErrors(EMPTY_DRAFT, wards);
  expect(Object.keys(errors).toSorted()).toEqual([
    "areaSqm", "description", "electricityUnit", "images", "location", "maxOccupants", "monthlyRent", "roomType", "street", "title", "ward", "waterUnit",
  ]);
  for (const [field, code] of Object.entries(errors)) expect(errorText(field as DraftErrorField, code)).not.toBe("Bạn kiểm tra lại ô này.");
});

test.each([
  [{ title: "Phòng" }, { title: "too_short" }],
  [{ roomType: "lau_dai" }, { roomType: "required" }],
  [{ areaSqm: "20,5" }, { areaSqm: "invalid" }],
  [{ areaSqm: "5000" }, { areaSqm: "too_high" }],
  [{ bedrooms: "0" }, { bedrooms: "too_low" }],
  [{ monthlyRent: "3.5" }, { monthlyRent: "invalid" }],
  [{ monthlyRent: "3500" }, { monthlyRent: "too_low" }],
  [{ deposit: "ba triệu" }, { deposit: "invalid" }],
  [{ electricityAmount: "" }, { electricityAmount: "required" }],
  [{ electricityUnit: "per_vehicle" }, { electricityUnit: "required" }],
  [{ parkingUnit: "per_vehicle", parkingAmount: "0" }, { parkingAmount: "too_low" }],
  [{ images: complete.images.slice(1) }, { images: "too_few" }],
  [{ ward: "Phường Lạ" }, { ward: "required" }],
  [{ latitude: "21.02", longitude: "105.85" }, { location: "invalid" }],
])("báo đúng ô sai %#", (change, errors) => {
  expect(check(change)).toEqual(errors);
});
