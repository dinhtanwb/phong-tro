import { expect, test, vi } from "vitest";
import type { ReviewStore } from "@/core/listings/ports";
import { MAX_REJECTION_REASON_LENGTH, rejectListing } from "@/core/listings/reject-listing";

const fake = (isWaiting = true) => ({ reject: vi.fn<ReviewStore["reject"]>(async () => isWaiting) });
const seen = new Date(0);
const admin = { id: "ad", role: "admin" as const };

test("admin từ chối được tin đang chờ, lý do được dọn gọn", async () => {
  const reviews = fake();
  expect(await rejectListing(reviews, admin, "tin", seen, "  Ảnh mờ.\r\nChụp lại giúp mình. ")).toBe("rejected");
  expect(reviews.reject).toHaveBeenCalledWith("ad", "tin", seen, "Ảnh mờ.\nChụp lại giúp mình.");
  expect(await rejectListing(fake(false), admin, "tin", seen, "Ảnh mờ")).toBe("not_found");
});

test.each(["", "  \r\n "])("thiếu lý do thì không từ chối %#", async (reason) => {
  const reviews = fake();
  expect(await rejectListing(reviews, admin, "tin", seen, reason)).toBe("reason_required");
  expect(reviews.reject).not.toHaveBeenCalled();
});

test("lý do không dài quá giới hạn", async () => {
  const reviews = fake();
  await rejectListing(reviews, admin, "tin", seen, "a".repeat(MAX_REJECTION_REASON_LENGTH + 1));
  expect(reviews.reject).toHaveBeenCalledWith("ad", "tin", seen, "a".repeat(MAX_REJECTION_REASON_LENGTH));
});

test.each([
  [null, "sign_in"], [{ id: "ad", role: "renter" as const }, "wrong_role"], [{ id: "ad", role: "landlord" as const }, "wrong_role"],
])("người khác không từ chối được %#", async (actor, status) => {
  const reviews = fake();
  expect(await rejectListing(reviews, actor, "tin", seen, "Ảnh mờ")).toBe(status);
  expect(reviews.reject).not.toHaveBeenCalled();
});
