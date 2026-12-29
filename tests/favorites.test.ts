import { expect, test, vi } from "vitest";
import { MAX_FAVORITES, saveListing, unsaveListing } from "@/core/listings/favorites";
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
