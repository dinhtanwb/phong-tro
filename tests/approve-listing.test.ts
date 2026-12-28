import { expect, test, vi } from "vitest";
import { approveListing } from "@/core/listings/approve-listing";
import type { ReviewStore } from "@/core/listings/ports";

const fake = (isWaiting = true) => ({ approve: vi.fn<ReviewStore["approve"]>(async () => isWaiting) });

test("admin duyệt được tin đang chờ", async () => {
  const reviews = fake();
  expect(await approveListing(reviews, { role: "admin" }, "tin")).toBe("approved");
  expect(reviews.approve).toHaveBeenCalledWith("tin");
  expect(await approveListing(fake(false), { role: "admin" }, "tin")).toBe("not_found");
});

test.each([
  [null, "sign_in"], [{ role: "renter" as const }, "wrong_role"], [{ role: "landlord" as const }, "wrong_role"],
])("người khác không duyệt được %#", async (actor, status) => {
  const reviews = fake();
  expect(await approveListing(reviews, actor, "tin")).toBe(status);
  expect(reviews.approve).not.toHaveBeenCalled();
});
