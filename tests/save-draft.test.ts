import { expect, test, vi } from "vitest";
import { cleanDraft, EMPTY_DRAFT, MAX_DESCRIPTION_LENGTH } from "@/core/listings/draft";
import { newImageKey } from "@/core/listings/images";
import type { ListingDraftStore, RemoveImages } from "@/core/listings/ports";
import { removeDraft } from "@/core/listings/remove-draft";
import { MAX_DRAFTS, saveDraft } from "@/core/listings/save-draft";

const landlord = { id: "an", role: "landlord" as const };
const removeImages = vi.fn<RemoveImages>(async () => {});
const fake = ({ count = 0, owned = true, images = [] as string[] } = {}) => ({
  find: vi.fn<ListingDraftStore["find"]>(async () => (owned ? { ...EMPTY_DRAFT, images } : null)),
  count: vi.fn<ListingDraftStore["count"]>(async () => count),
  create: vi.fn<ListingDraftStore["create"]>(async () => "moi"),
  update: vi.fn<ListingDraftStore["update"]>(async () => owned),
});

test("làm sạch dữ liệu form, bỏ ô lạ và phần quá dài", () => {
  const draft = cleanDraft({ title: "  Phòng đẹp ", description: `a\r\nb${"c".repeat(MAX_DESCRIPTION_LENGTH)}`, ownerId: "nguoi-khac", areaSqm: 20 });
  expect(draft).toMatchObject({ title: "Phòng đẹp", areaSqm: "" });
  expect(draft.description.startsWith("a\nb")).toBe(true);
  expect(draft.description).toHaveLength(MAX_DESCRIPTION_LENGTH);
  expect(draft).not.toHaveProperty("ownerId");
});

test("nháp mới thì tạo, nháp cũ thì sửa, luôn theo người đang đăng nhập", async () => {
  const drafts = fake();
  expect(await saveDraft({ drafts, removeImages }, landlord, null, EMPTY_DRAFT)).toEqual({ status: "saved", id: "moi" });
  expect(drafts.create).toHaveBeenCalledWith("an", EMPTY_DRAFT);
  expect(await saveDraft({ drafts, removeImages }, landlord, "cu", EMPTY_DRAFT)).toEqual({ status: "saved", id: "cu" });
  expect(drafts.update).toHaveBeenCalledWith("an", "cu", EMPTY_DRAFT);
});

test("nháp của người khác coi như không có, quá nhiều nháp thì dừng", async () => {
  expect(await saveDraft({ drafts: fake({ owned: false }), removeImages }, landlord, "cua-binh", EMPTY_DRAFT)).toEqual({ status: "not_found" });
  expect(await saveDraft({ drafts: fake({ count: MAX_DRAFTS }), removeImages }, landlord, null, EMPTY_DRAFT)).toEqual({ status: "too_many" });
});

test("admin đăng tin được như chủ trọ, nhưng không sửa được nháp của người khác", async () => {
  const admin = { id: "ad", role: "admin" as const };
  const drafts = fake();
  expect(await saveDraft({ drafts, removeImages }, admin, null, EMPTY_DRAFT)).toEqual({ status: "saved", id: "moi" });
  expect(drafts.create).toHaveBeenCalledWith("ad", EMPTY_DRAFT);
  expect(await saveDraft({ drafts: fake({ owned: false }), removeImages }, admin, "cua-binh", EMPTY_DRAFT)).toEqual({ status: "not_found" });
});

test("người thuê và khách không lưu được", async () => {
  const drafts = fake();
  expect(await saveDraft({ drafts, removeImages }, null, null, EMPTY_DRAFT)).toEqual({ status: "sign_in" });
  expect(await saveDraft({ drafts, removeImages }, { id: "x", role: "renter" }, "cu", EMPTY_DRAFT)).toEqual({ status: "wrong_role" });
  expect(drafts.create).not.toHaveBeenCalled();
  expect(drafts.update).not.toHaveBeenCalled();
});

test("chỉ chủ trọ đang đăng nhập xóa được nháp của mình", async () => {
  const drafts = {
    find: vi.fn<ListingDraftStore["find"]>(async () => ({ ...EMPTY_DRAFT, images: ["anh"] })),
    remove: vi.fn<ListingDraftStore["remove"]>(async () => {}),
  };
  expect(await removeDraft({ drafts, removeImages }, null, "cu")).toBe("sign_in");
  expect(await removeDraft({ drafts, removeImages }, { id: "x", role: "renter" }, "cu")).toBe("wrong_role");
  expect(drafts.remove).not.toHaveBeenCalled();
  expect(await removeDraft({ drafts, removeImages }, landlord, "cu")).toBe("removed");
  expect(drafts.remove).toHaveBeenCalledWith("an", "cu");
  expect(removeImages).toHaveBeenLastCalledWith(["anh"]);
});

test("tiện ích: bỏ mã trùng và giá trị không phải chữ", () => {
  expect(cleanDraft({ amenities: ["wifi", "wifi", " kitchen_private ", 5, ""] }).amenities).toEqual(["wifi", "kitchen_private"]);
  expect(cleanDraft({ amenities: "wifi" }).amenities).toEqual([]);
});

test("nội quy: mỗi dòng một điều, bỏ dòng trống", () => {
  expect(cleanDraft({ houseRules: " Không hút thuốc \r\n\r\n  Giữ yên lặng" }).houseRules).toBe("Không hút thuốc\nGiữ yên lặng");
});

test("không gắn được ảnh của người khác vào tin của mình", async () => {
  const [mine, theirs] = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"].map((id) => newImageKey(id, "image/jpeg")) as [string, string];
  const drafts = fake();
  await saveDraft({ drafts, removeImages }, { id: "11111111-1111-4111-8111-111111111111", role: "landlord" }, null, { ...EMPTY_DRAFT, images: [theirs, mine] });
  expect(drafts.create.mock.calls[0]![1].images).toEqual([mine]);
});

test("lưu nháp thì xóa tệp của những ảnh đã bỏ, giữ ảnh còn dùng", async () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const [kept, dropped] = [newImageKey(id, "image/jpeg"), newImageKey(id, "image/jpeg")];
  const drafts = fake({ images: [kept, dropped] });
  await saveDraft({ drafts, removeImages }, { id, role: "landlord" }, "cu", { ...EMPTY_DRAFT, images: [kept] });
  expect(removeImages).toHaveBeenLastCalledWith([dropped]);
  removeImages.mockClear();
  drafts.update.mockResolvedValueOnce(false);
  await saveDraft({ drafts, removeImages }, { id, role: "landlord" }, "cu", EMPTY_DRAFT);
  expect(removeImages).not.toHaveBeenCalled();
});
