import { expect, test, vi } from "vitest";
import { markSavedSeen, MAX_FAVORITES, MAX_NOTE_LENGTH, saveListing, setSavedNote, unsaveListing } from "@/core/listings/favorites";
import type { FavoriteStore } from "@/core/listings/ports";

test("phải đăng nhập mới lưu được, và chỉ lưu cho chính mình", async () => {
  const add = vi.fn<FavoriteStore["add"]>(async () => "saved");
  expect(await saveListing({ add }, null, "tin")).toBe("sign_in");
  expect(add).not.toHaveBeenCalled();
  expect(await saveListing({ add }, { id: "an" }, "tin")).toBe("saved");
  expect(add).toHaveBeenCalledWith("an", "tin", MAX_FAVORITES);
  add.mockResolvedValueOnce("too_many");
  expect(await saveListing({ add }, { id: "an" }, "tin")).toBe("too_many");
});

test("chỉ bỏ lưu trong danh sách của chính mình", async () => {
  const remove = vi.fn<FavoriteStore["remove"]>(async () => {});
  expect(await unsaveListing({ remove }, null, "tin")).toBe("sign_in");
  expect(remove).not.toHaveBeenCalled();
  expect(await unsaveListing({ remove }, { id: "an" }, "tin")).toBe("removed");
  expect(remove).toHaveBeenCalledWith("an", "tin");
});

test("chỉ ghi nhận đã xem cho chính mình", async () => {
  const markSeen = vi.fn<FavoriteStore["markSeen"]>(async () => {});
  expect(await markSavedSeen({ markSeen }, null)).toBe("sign_in");
  expect(markSeen).not.toHaveBeenCalled();
  expect(await markSavedSeen({ markSeen }, { id: "an" })).toBe("done");
  expect(markSeen).toHaveBeenCalledWith("an");
});

test("ghi chú được dọn gọn, chỉ ghi vào tin mình đã lưu", async () => {
  const setNote = vi.fn<FavoriteStore["setNote"]>(async () => true);
  expect(await setSavedNote({ setNote }, null, "tin", "x")).toBe("sign_in");
  expect(setNote).not.toHaveBeenCalled();
  expect(await setSavedNote({ setNote }, { id: "an" }, "tin", "  Hẹn xem\r\nthứ bảy ")).toBe("saved");
  expect(setNote).toHaveBeenLastCalledWith("an", "tin", "Hẹn xem\nthứ bảy");
  await setSavedNote({ setNote }, { id: "an" }, "tin", "a".repeat(MAX_NOTE_LENGTH + 9));
  expect(setNote).toHaveBeenLastCalledWith("an", "tin", "a".repeat(MAX_NOTE_LENGTH));
  setNote.mockResolvedValueOnce(false);
  expect(await setSavedNote({ setNote }, { id: "an" }, "tin", "x")).toBe("not_found");
});
