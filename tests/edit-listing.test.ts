import { expect, test, vi } from "vitest";
import { cleanDraft, type DraftValues } from "@/core/listings/draft";
import { editListing, listingToDraft } from "@/core/listings/edit-listing";
import { newImageKey } from "@/core/listings/images";
import type { AddressLocator, OwnListingStore, RemoveImages } from "@/core/listings/ports";
import { draftToListing } from "@/core/listings/submit-draft";
import type { ListingDetail, ListingStatus } from "@/core/listings/types";

const actor = { id: "11111111-1111-4111-8111-111111111111", role: "landlord" as const, emailVerified: true, phone: "0901234567" };
const amenities = [{ code: "wifi", name: "Wifi" }, { code: "kitchen_private", name: "Bếp riêng" }];
const known = { wards: ["Phường A", "Phường B"], amenities: amenities.map(({ code }) => code) };
const [first, second, third, fourth] = [1, 2, 3, 4].map(() => newImageKey(actor.id, "image/jpeg")) as [string, string, string, string];
const detail: ListingDetail = {
  id: "tin", title: "Căn hộ mini gần trường", description: "Phòng thoáng, có cửa sổ, gần chợ và trạm xe buýt.", houseRules: "Giữ yên lặng",
  roomType: "mini_apartment", monthlyRent: 3_500_000, deposit: 0, areaSqm: 20, bedrooms: 2, maxOccupants: 3, houseNumber: "12/5",
  street: "Lý Thường Kiệt", ward: "Phường A", legacyArea: "Quận 10", latitude: 10.77, longitude: 106.65, isVerified: false, isSample: false,
  createdAt: new Date(0), updatedAt: new Date(0), landlordName: "An", landlordPhone: actor.phone, landlordPhoneVerified: false,
  fees: [{ type: "electricity", unit: "per_kwh", amount: 3500 }, { type: "water", unit: "per_m3", amount: 0 }],
  imageKeys: [first, second, third, fourth], amenities: ["Wifi", "Bếp riêng"],
};
const values = listingToDraft(detail, amenities);

const setup = ({ status = "published" as ListingStatus, street = detail.street, owned = true, updated = true, pinned = true } = {}) => ({
  places: { locate: vi.fn<AddressLocator["locate"]>(() => ({ latitude: 10.8, longitude: 106.7 })) },
  own: {
    find: vi.fn<OwnListingStore["find"]>(async () => (owned ? { status, rejectionReason: null, blockedReason: null, detail: { ...detail, street, ...(pinned ? {} : { latitude: null, longitude: null }) } } : null)),
    update: vi.fn<OwnListingStore["update"]>(async () => updated),
  },
  removeImages: vi.fn<RemoveImages>(async () => {}),
});
const edit = (deps: ReturnType<typeof setup>, change: Partial<DraftValues> = {}, who: Parameters<typeof editListing>[1] = actor) =>
  editListing(deps, who, "tin", cleanDraft({ ...values, ...change }), known);

test("mở form sửa rồi lưu ngay thì nội dung không đổi", () => {
  expect(values).toMatchObject({ monthlyRent: "3.500.000", deposit: "", electricityAmount: "3.500", waterUnit: "mien_phi", waterAmount: "", parkingUnit: "" });
  const { title, description, houseRules, roomType, monthlyRent, deposit, areaSqm, bedrooms, maxOccupants, houseNumber, street, ward, legacyArea, fees, imageKeys } = detail;
  expect(draftToListing(values, known)).toEqual({
    title, description, houseRules, roomType, monthlyRent, deposit, areaSqm, bedrooms, maxOccupants, houseNumber, street, ward, legacyArea, fees, imageKeys,
    latitude: null, longitude: null, amenityCodes: ["wifi", "kitchen_private"],
  });
});

test.each(["pending", "published", "rejected", "hidden"] as const)("chủ tin sửa được tin %s", async (status) => {
  const deps = setup({ status });
  expect(await edit(deps, { monthlyRent: "4.000.000", images: [second, first, third] })).toBe("sent");
  expect(deps.own.update).toHaveBeenCalledWith(actor.id, "tin", expect.objectContaining({ monthlyRent: 4_000_000, imageKeys: [second, first, third] }), "pending");
  expect(deps.removeImages).toHaveBeenCalledWith([fourth]);
});

test.each<Partial<DraftValues>>([
  { monthlyRent: "3.600.000" }, { deposit: "1.000.000" }, { electricityAmount: "4.000" }, { internetUnit: "mien_phi" }, { ward: "Phường B" }, { street: "Tô Hiến Thành" },
  { houseNumber: "1" }, { legacyArea: "" }, { images: [first, second, third] }, { title: "Tiêu đề mới cho phòng" }, { description: `${detail.description} Gọi số khác.` }, { houseRules: "" },
])("tin đang hiển thị phải duyệt lại khi đổi %o", async (change) => {
  const deps = setup();
  expect(await edit(deps, change)).toBe("sent");
  expect(deps.own.update.mock.lastCall![3]).toBe("pending");
});

test.each<Partial<DraftValues>>([
  {}, { areaSqm: "25" }, { bedrooms: "3" }, { maxOccupants: "4" }, { roomType: "whole_house" }, { amenities: [] }, { images: [fourth, first, second, third] },
])("tin đang hiển thị giữ nguyên trạng thái khi chỉ đổi %o", async (change) => {
  const deps = setup();
  expect(await edit(deps, change)).toBe("saved");
  expect(deps.own.update.mock.lastCall![3]).toBe("published");
});

test("tin cũ lưu kèm chữ Đường thì không bị coi là đổi địa chỉ", async () => {
  const deps = setup({ street: "Đường Lý Thường Kiệt" });
  expect(await edit(deps, { areaSqm: "25" })).toBe("saved");
  expect(deps.own.update.mock.lastCall![2]).toMatchObject({ street: "Lý Thường Kiệt", latitude: 10.77 });
});

test("tin đang ẩn vẫn ẩn khi chỉ đổi chỗ không cần duyệt", async () => {
  const deps = setup({ status: "hidden" });
  expect(await edit(deps, { areaSqm: "25" })).toBe("saved");
  expect(deps.own.update.mock.lastCall![3]).toBe("hidden");
});

test.each(["pending", "rejected"] as const)("tin %s không tự lên sóng dù không đổi gì", async (status) => {
  const deps = setup({ status });
  expect(await edit(deps)).toBe("sent");
  expect(deps.own.update.mock.lastCall![3]).toBe("pending");
});

test("giữ vị trí và nhãn xác minh khi địa chỉ không đổi, đổi địa chỉ thì đặt lại vị trí và gỡ nhãn", async () => {
  const deps = setup();
  await edit(deps, { title: "Tiêu đề mới cho phòng" });
  expect(deps.own.update.mock.lastCall![2]).toMatchObject({ latitude: 10.77, longitude: 106.65 });
  expect(deps.own.update.mock.lastCall![2]).not.toHaveProperty("isVerified");
  for (const change of [{ ward: "Phường B" }, { street: "Tô Hiến Thành" }, { houseNumber: "" }]) {
    await edit(deps, change);
    expect(deps.own.update.mock.lastCall![2]).toMatchObject({ latitude: 10.8, longitude: 106.7, isVerified: false });
  }
  deps.places.locate.mockReturnValueOnce(null);
  await edit(deps, { street: "Đường lạ" });
  expect(deps.own.update.mock.lastCall![2]).toMatchObject({ latitude: null, longitude: null, isVerified: false });
});

test("tin cũ chưa có vị trí thì được đặt khi sửa, không phải duyệt lại", async () => {
  const deps = setup({ pinned: false });
  expect(await edit(deps, { areaSqm: "25" })).toBe("saved");
  expect(deps.own.update.mock.lastCall![2]).toMatchObject({ latitude: 10.8, longitude: 106.7 });
});

test.each([
  [null, "sign_in"], [{ ...actor, role: "renter" as const }, "wrong_role"], [{ ...actor, phone: null }, "not_ready"], [{ ...actor, emailVerified: false }, "not_ready"],
])("không sửa được khi chưa đủ điều kiện %#", async (who, status) => {
  const deps = setup();
  expect(await edit(deps, {}, who)).toBe(status);
  expect(deps.own.update).not.toHaveBeenCalled();
});

test("không sửa được tin của người khác, kể cả admin, và tin đã cho thuê", async () => {
  for (const [deps, who] of [
    [setup({ owned: false }), actor], [setup({ owned: false }), { ...actor, role: "admin" as const }], [setup({ status: "rented" }), actor],
  ] as const) {
    expect(await edit(deps, {}, who)).toBe("not_found");
    expect(deps.own.update).not.toHaveBeenCalled();
  }
});

test("thiếu thông tin hoặc dùng ảnh của người khác thì không lưu", async () => {
  const deps = setup();
  expect(await edit(deps, { title: "" })).toBe("incomplete");
  const theirs = newImageKey("22222222-2222-4222-8222-222222222222", "image/jpeg");
  expect(await edit(deps, { images: [first, second, theirs] })).toBe("incomplete");
  expect(deps.own.update).not.toHaveBeenCalled();
});

test("lưu không thành công thì không xóa ảnh cũ", async () => {
  const deps = setup({ updated: false });
  expect(await edit(deps, { images: [first, second, third] })).toBe("not_found");
  expect(deps.removeImages).not.toHaveBeenCalled();
});
