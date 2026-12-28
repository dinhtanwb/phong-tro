import { expect, test, vi } from "vitest";
import { duplicateListing } from "@/core/listings/duplicate-listing";
import type { ListingDraftStore, OwnListingStore } from "@/core/listings/ports";
import { MAX_DRAFTS } from "@/core/listings/save-draft";
import type { ListingDetail } from "@/core/listings/types";

const landlord = { id: "an", role: "landlord" as const };
const amenities = [{ code: "wifi", name: "Wifi" }];
const detail: ListingDetail = {
  id: "tin", title: "Phòng tầng 2", description: "Mô tả", houseRules: "", roomType: "room", monthlyRent: 3_000_000, deposit: 0, areaSqm: 20, bedrooms: 1, maxOccupants: 2,
  houseNumber: "", street: "Lý Thường Kiệt", ward: "Phường A", legacyArea: "", latitude: null, longitude: null, isVerified: true, isSample: false,
  createdAt: new Date(0), updatedAt: new Date(0), landlordName: "An", landlordPhone: null, fees: [], imageKeys: ["anh"], amenities: ["Wifi"],
};
const setup = ({ owned = true, count = 0 } = {}) => ({
  own: { find: vi.fn<OwnListingStore["find"]>(async () => (owned ? { status: "rented", rejectionReason: null, detail } : null)) },
  drafts: { count: vi.fn<ListingDraftStore["count"]>(async () => count), create: vi.fn<ListingDraftStore["create"]>(async () => "nhap") },
});

test("chép nội dung thành bản nháp mới, không chép ảnh", async () => {
  const deps = setup();
  expect(await duplicateListing(deps, landlord, "tin", amenities)).toEqual({ status: "created", id: "nhap" });
  expect(deps.own.find).toHaveBeenCalledWith("an", "tin");
  expect(deps.drafts.create).toHaveBeenCalledWith("an", expect.objectContaining({ title: "Phòng tầng 2", monthlyRent: "3.000.000", amenities: ["wifi"], images: [] }));
});

test("không chép được tin của người khác, khi quá nhiều nháp, hoặc khi không phải chủ trọ", async () => {
  for (const [deps, who, status] of [
    [setup({ owned: false }), landlord, "not_found"], [setup({ count: MAX_DRAFTS }), landlord, "too_many"],
    [setup(), null, "sign_in"], [setup(), { id: "x", role: "renter" as const }, "wrong_role"],
  ] as const) {
    expect(await duplicateListing(deps, who, "tin", amenities)).toEqual({ status });
    expect(deps.drafts.create).not.toHaveBeenCalled();
  }
});
