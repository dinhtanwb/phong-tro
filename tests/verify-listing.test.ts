import { expect, test, vi } from "vitest";
import type { ReviewStore } from "@/core/listings/ports";
import { verifyListing } from "@/core/listings/verify-listing";

const seen = new Date(0);
const outsiders = [[null, "sign_in"], [{ role: "renter" as const }, "wrong_role"], [{ role: "landlord" as const }, "wrong_role"]] as const;

test("admin gắn được nhãn đã xác minh cho đúng bản đã xem", async () => {
  const verify = vi.fn<ReviewStore["verify"]>(async () => true);
  expect(await verifyListing({ verify }, { role: "admin" }, "tin", seen)).toBe("done");
  expect(verify).toHaveBeenCalledWith("tin", seen);
  verify.mockResolvedValueOnce(false);
  expect(await verifyListing({ verify }, { role: "admin" }, "tin", seen)).toBe("not_found");
});

test.each(outsiders)("người khác không gắn được nhãn %#", async (actor, status) => {
  const verify = vi.fn<ReviewStore["verify"]>(async () => true);
  expect(await verifyListing({ verify }, actor, "tin", seen)).toBe(status);
  expect(verify).not.toHaveBeenCalled();
});
