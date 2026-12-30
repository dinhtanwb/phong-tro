import { expect, test, vi } from "vitest";
import { duplicateListing } from "@/core/listings/duplicate-listing";
import { isOwnImage, newImageKey } from "@/core/listings/images";
import type { ImageStorage, ListingDraftStore, OwnListingStore, RemoveImages } from "@/core/listings/ports";
import { MAX_DRAFTS } from "@/core/listings/save-draft";
import type { ListingDetail } from "@/core/listings/types";

const landlord = { id: "11111111-1111-4111-8111-111111111111", role: "landlord" as const };
const amenities = [{ code: "wifi", name: "Wifi" }];
const originals = [newImageKey(landlord.id, "image/jpeg"), newImageKey(landlord.id, "image/png")];
const detail: ListingDetail = {
  id: "tin", title: "Phòng tầng 2", description: "Mô tả", houseRules: "", roomType: "room", monthlyRent: 3_000_000, deposit: 0, areaSqm: 20, bedrooms: 1, maxOccupants: 2,
  houseNumber: "", street: "Lý Thường Kiệt", ward: "Phường A", legacyArea: "", latitude: null, longitude: null, isVerified: true, isSample: false,
  createdAt: new Date(0), updatedAt: new Date(0), landlordName: "An", landlordPhone: null, landlordPhoneVerified: false, fees: [], imageKeys: originals, amenities: ["Wifi"],
};
const setup = ({ owned = true, count = 0 } = {}) => ({
  own: { find: vi.fn<OwnListingStore["find"]>(async () => (owned ? { status: "rented", rejectionReason: null, blockedReason: null, detail } : null)) },
  drafts: { count: vi.fn<ListingDraftStore["count"]>(async () => count), create: vi.fn<ListingDraftStore["create"]>(async () => "nhap") },
  storage: { copy: vi.fn<ImageStorage["copy"]>(async () => {}) },
  removeImages: vi.fn<RemoveImages>(async () => {}),
});

test("chép nội dung thành bản nháp mới, ảnh thành tệp riêng, đúng thứ tự", async () => {
  const deps = setup();
  expect(await duplicateListing(deps, landlord, "tin", amenities)).toEqual({ status: "created", id: "nhap", missingImages: 0 });
  expect(deps.own.find).toHaveBeenCalledWith(landlord.id, "tin");
  expect(deps.drafts.create).toHaveBeenCalledWith(landlord.id, expect.objectContaining({ title: "Phòng tầng 2", monthlyRent: "3.000.000", amenities: ["wifi"] }));
  const { images } = deps.drafts.create.mock.lastCall![1];
  expect(deps.storage.copy.mock.calls).toEqual(originals.map((key, i) => [key, images[i]]));
  expect(images.map((key) => key.split(".").pop())).toEqual(["jpg", "png"]);
  expect(images.every((key) => isOwnImage(landlord.id, key) && !originals.includes(key))).toBe(true);
});

test("ảnh nào chép lỗi thì bỏ qua và báo số ảnh thiếu", async () => {
  const deps = setup();
  deps.storage.copy.mockRejectedValueOnce(new Error("mất tệp"));
  expect(await duplicateListing(deps, landlord, "tin", amenities)).toMatchObject({ status: "created", missingImages: 1 });
  expect(deps.drafts.create.mock.lastCall![1].images).toHaveLength(1);
});

test("không lưu được nháp thì dọn các ảnh vừa chép", async () => {
  const deps = setup();
  deps.drafts.create.mockRejectedValueOnce(new Error("mất kết nối"));
  await expect(duplicateListing(deps, landlord, "tin", amenities)).rejects.toThrow("mất kết nối");
  expect(deps.removeImages).toHaveBeenCalledWith(deps.storage.copy.mock.calls.map(([, to]) => to));
});

test("không chép được tin của người khác, khi quá nhiều nháp, hoặc khi không phải chủ trọ", async () => {
  for (const [deps, who, status] of [
    [setup({ owned: false }), landlord, "not_found"], [setup({ count: MAX_DRAFTS }), landlord, "too_many"],
    [setup(), null, "sign_in"], [setup(), { id: "x", role: "renter" as const }, "wrong_role"],
  ] as const) {
    expect(await duplicateListing(deps, who, "tin", amenities)).toEqual({ status });
    expect(deps.drafts.create).not.toHaveBeenCalled();
    expect(deps.storage.copy).not.toHaveBeenCalled();
  }
});
