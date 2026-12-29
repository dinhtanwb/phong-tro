import { expect, test, vi } from "vitest";
import type { ReviewStore } from "@/core/listings/ports";
import { unverifyListing, verifyListing } from "@/core/listings/verify-listing";

const seen = new Date(0);
const outsiders = [[null, "sign_in"], [{ id: "ad", role: "renter" as const }, "wrong_role"], [{ id: "ad", role: "landlord" as const }, "wrong_role"]] as const;

test("admin gắn được nhãn đã xác minh cho đúng bản đã xem", async () => {
  const verify = vi.fn<ReviewStore["verify"]>(async () => true);
  expect(await verifyListing({ verify }, { id: "ad", role: "admin" }, "tin", seen)).toBe("done");
  expect(verify).toHaveBeenCalledWith("ad", "tin", seen);
  verify.mockResolvedValueOnce(false);
  expect(await verifyListing({ verify }, { id: "ad", role: "admin" }, "tin", seen)).toBe("not_found");
});

test.each(outsiders)("người khác không gắn được nhãn %#", async (actor, status) => {
  const verify = vi.fn<ReviewStore["verify"]>(async () => true);
  expect(await verifyListing({ verify }, actor, "tin", seen)).toBe(status);
  expect(verify).not.toHaveBeenCalled();
});

test("chỉ admin gỡ được nhãn", async () => {
  const unverify = vi.fn<ReviewStore["unverify"]>(async () => true);
  for (const [actor, status] of outsiders) expect(await unverifyListing({ unverify }, actor, "tin")).toBe(status);
  expect(unverify).not.toHaveBeenCalled();
  expect(await unverifyListing({ unverify }, { id: "ad", role: "admin" }, "tin")).toBe("done");
  expect(unverify).toHaveBeenCalledWith("ad", "tin");
  unverify.mockResolvedValueOnce(false);
  expect(await unverifyListing({ unverify }, { id: "ad", role: "admin" }, "tin")).toBe("not_found");
});
