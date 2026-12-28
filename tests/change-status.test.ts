import { expect, test, vi } from "vitest";
import { changesFrom, changeStatus } from "@/core/listings/change-status";
import type { OwnListingStore } from "@/core/listings/ports";

const landlord = { id: "an", role: "landlord" as const };
const fake = (changed = true) => ({ changeStatus: vi.fn<OwnListingStore["changeStatus"]>(async () => changed) });

test.each([
  ["hide", ["published"], "hidden"],
  ["show", ["hidden"], "published"],
  ["mark_rented", ["published", "hidden"], "rented"],
  ["reopen", ["rented"], "published"],
] as const)("chủ tin đổi được trạng thái: %s", async (change, from, to) => {
  const own = fake();
  expect(await changeStatus(own, landlord, "tin", change)).toBe("changed");
  expect(own.changeStatus).toHaveBeenCalledWith("an", "tin", from, to);
  expect(await changeStatus(fake(false), landlord, "tin", change)).toBe("not_found");
});

test("không có cách nào tự đưa tin chưa duyệt lên", () => {
  expect(changesFrom("pending")).toEqual([]);
  expect(changesFrom("rejected")).toEqual([]);
});

test("khách, người thuê và yêu cầu lạ đều bị chặn", async () => {
  const own = fake();
  expect(await changeStatus(own, null, "tin", "hide")).toBe("sign_in");
  expect(await changeStatus(own, { id: "x", role: "renter" }, "tin", "hide")).toBe("wrong_role");
  for (const change of ["publish", "toString", ""]) expect(await changeStatus(own, landlord, "tin", change)).toBe("not_found");
  expect(own.changeStatus).not.toHaveBeenCalled();
});
