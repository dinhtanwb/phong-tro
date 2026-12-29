import { expect, test, vi } from "vitest";
import { approveListing } from "@/core/listings/approve-listing";
import type { ReviewStore } from "@/core/listings/ports";

const fake = (isWaiting = true) => ({ approve: vi.fn<ReviewStore["approve"]>(async () => isWaiting) });

const seen = new Date(0);

test("admin duyệt được tin đang chờ", async () => {
  const reviews = fake();
  expect(await approveListing(reviews, { id: "ad", role: "admin" }, "tin", seen)).toBe("approved");
  expect(reviews.approve).toHaveBeenCalledWith("ad", "tin", seen);
  expect(await approveListing(fake(false), { id: "ad", role: "admin" }, "tin", seen)).toBe("not_found");
});

test.each([
  [null, "sign_in"], [{ id: "ad", role: "renter" as const }, "wrong_role"], [{ id: "ad", role: "landlord" as const }, "wrong_role"],
])("người khác không duyệt được %#", async (actor, status) => {
  const reviews = fake();
  expect(await approveListing(reviews, actor, "tin", seen)).toBe(status);
  expect(reviews.approve).not.toHaveBeenCalled();
});
