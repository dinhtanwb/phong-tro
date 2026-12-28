import { expect, test, vi } from "vitest";
import { cleanDraft, EMPTY_DRAFT, type DraftValues } from "@/core/listings/draft";
import { newImageKey } from "@/core/listings/images";
import type { ListingDraftStore } from "@/core/listings/ports";
import { previewDraft } from "@/core/listings/preview-draft";
import { draftToListing, missingRequirements, submitDraft } from "@/core/listings/submit-draft";

const actor = { id: "11111111-1111-4111-8111-111111111111", role: "landlord" as const, emailVerified: true, phone: "0901234567" };
const known = { wards: ["Phường A"], amenities: ["wifi"] };
const complete = cleanDraft({
  title: "Phòng có gác gần trường", roomType: "room", areaSqm: "20", bedrooms: "3", maxOccupants: "2",
  description: "Phòng thoáng, có cửa sổ, gần chợ và trạm xe buýt.", monthlyRent: "3.500.000",
  electricityUnit: "per_kwh", electricityAmount: "3.500", waterUnit: "mien_phi",
  ward: "Phường A", street: "Đường Lý Thường Kiệt", houseNumber: "12/5",
  amenities: ["wifi", "ma_la"], images: [1, 2, 3].map(() => newImageKey(actor.id, "image/jpeg")),
});
const fake = (draft: DraftValues | null = complete) => ({
  find: vi.fn<ListingDraftStore["find"]>(async () => draft),
  submit: vi.fn<ListingDraftStore["submit"]>(async (_owner, _id, toListing) => (draft && toListing(draft) ? "tin-moi" : null)),
});

test("đổi bản nháp thành tin hoàn chỉnh", () => {
  expect(draftToListing(complete, known)).toMatchObject({
    monthlyRent: 3_500_000, deposit: 0, areaSqm: 20, bedrooms: 1, street: "Lý Thường Kiệt", houseNumber: "12/5",
    latitude: null, longitude: null, amenityCodes: ["wifi"], imageKeys: complete.images,
    fees: [{ type: "electricity", unit: "per_kwh", amount: 3500 }, { type: "water", unit: "per_m3", amount: 0 }],
  });
  expect(draftToListing({ ...complete, roomType: "whole_house" }, known)?.bedrooms).toBe(3);
  expect(draftToListing(EMPTY_DRAFT, known)).toBeNull();
});

test("gửi được khi tin đủ thông tin, đã xác nhận email và có số điện thoại", async () => {
  const drafts = fake();
  expect(await submitDraft(drafts, actor, "nhap", known)).toEqual({ status: "sent", id: "tin-moi" });
  expect(drafts.submit).toHaveBeenCalledWith(actor.id, "nhap", expect.any(Function));
  expect(await submitDraft(fake(), { ...actor, role: "admin" }, "nhap", known)).toEqual({ status: "sent", id: "tin-moi" });
});

test.each([
  [null, "sign_in"],
  [{ ...actor, role: "renter" as const }, "wrong_role"],
  [{ ...actor, emailVerified: false }, "not_ready"],
  [{ ...actor, phone: null }, "not_ready"],
])("không gửi khi chưa đủ điều kiện %#", async (who, status) => {
  const drafts = fake();
  expect(await submitDraft(drafts, who, "nhap", known)).toEqual({ status });
  expect(drafts.submit).not.toHaveBeenCalled();
});

test("nháp cũ còn vị trí ghim vẫn gửi được, vị trí để trống", () => {
  const old = cleanDraft({ ...complete, latitude: "10.7722", longitude: "106.6577" });
  expect(draftToListing(old, known)).toMatchObject({ latitude: null, longitude: null });
});

test("nháp thiếu thông tin hoặc không phải của mình thì không gửi", async () => {
  expect(await submitDraft(fake({ ...complete, images: [] }), actor, "nhap", known)).toEqual({ status: "incomplete" });
  expect(await submitDraft(fake(null), actor, "nhap", known)).toEqual({ status: "not_found" });
});

test("nêu rõ còn thiếu điều kiện nào", () => {
  expect(missingRequirements(actor)).toEqual([]);
  expect(missingRequirements({ emailVerified: false, phone: "123" })).toEqual(["email", "phone"]);
});

test("xem trước hiện đúng tiện ích, ảnh và liên hệ", () => {
  const deps = { images: { toPublicUrl: (key: string) => `/x/${key}` }, wards: known.wards, amenities: [{ code: "wifi", name: "Wifi" }, { code: "khac", name: "Khác" }] };
  const owner = { fullName: "Chị Lan", phone: "0901234567" };
  expect(previewDraft(deps, owner, "nhap", complete)).toMatchObject({
    amenities: ["Wifi"], imageUrls: complete.images.map((key) => `/x/${key}`), contact: { status: "available", landlordName: "Chị Lan", phone: "0901234567" },
  });
  expect(previewDraft(deps, owner, "nhap", EMPTY_DRAFT)).toBeNull();
});
