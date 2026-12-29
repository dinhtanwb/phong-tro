import { expect, test, vi } from "vitest";
import { blockListing, isBlockable, MAX_BLOCK_REASON_LENGTH, unblockListing } from "@/core/listings/block-listing";
import { changesFrom } from "@/core/listings/change-status";
import { isEditable } from "@/core/listings/edit-listing";
import type { ReviewStore } from "@/core/listings/ports";
import { isLocatable } from "@/core/listings/set-location";
import { LISTING_STATUSES } from "@/core/listings/types";

const admin = { id: "ad", role: "admin" as const };
const others = [[null, "sign_in"], [{ id: "x", role: "renter" as const }, "wrong_role"], [{ id: "x", role: "landlord" as const }, "wrong_role"]] as const;
const fake = (found = true) => ({ block: vi.fn<ReviewStore["block"]>(async () => found) });

test("admin ẩn được tin vi phạm, lý do bắt buộc và được dọn gọn", async () => {
  const reviews = fake();
  expect(await blockListing(reviews, admin, "tin", " \r\n ")).toBe("reason_required");
  expect(reviews.block).not.toHaveBeenCalled();
  expect(await blockListing(reviews, admin, "tin", "  Ảnh giả.\r\n")).toBe("blocked");
  expect(reviews.block).toHaveBeenCalledWith("ad", "tin", "Ảnh giả.");
  await blockListing(reviews, admin, "tin", "a".repeat(MAX_BLOCK_REASON_LENGTH + 1));
  expect(reviews.block).toHaveBeenLastCalledWith("ad", "tin", "a".repeat(MAX_BLOCK_REASON_LENGTH));
  expect(await blockListing(fake(false), admin, "tin", "Ảnh giả")).toBe("not_found");
});

test.each(others)("người khác không ẩn được %#", async (actor, result) => {
  const reviews = fake();
  expect(await blockListing(reviews, actor, "tin", "Ảnh giả")).toBe(result);
  expect(reviews.block).not.toHaveBeenCalled();
});

test("chỉ admin khôi phục được tin bị ẩn nhầm", async () => {
  const reviews = { unblock: vi.fn<ReviewStore["unblock"]>(async () => true) };
  for (const [actor, result] of others) expect(await unblockListing(reviews, actor, "tin")).toBe(result);
  expect(reviews.unblock).not.toHaveBeenCalled();
  expect(await unblockListing(reviews, admin, "tin")).toBe("unblocked");
  expect(reviews.unblock).toHaveBeenCalledWith("ad", "tin");
  reviews.unblock.mockResolvedValueOnce(false);
  expect(await unblockListing(reviews, admin, "tin")).toBe("not_found");
});

test("chủ trọ không có cách nào tự đưa tin bị ẩn lên lại", () => {
  expect(changesFrom("blocked")).toEqual([]);
  expect(isEditable("blocked")).toBe(false);
  expect(isLocatable("blocked")).toBe(false);
  expect(LISTING_STATUSES.filter(isBlockable)).toEqual(["published", "rented", "hidden"]);
});
