import { expect, test, vi } from "vitest";
import type { OwnListingStore, RemoveImages } from "@/core/listings/ports";
import { removeListing } from "@/core/listings/remove-listing";

const setup = () => ({ own: { remove: vi.fn<OwnListingStore["remove"]>(async () => ["anh"]) }, removeImages: vi.fn<RemoveImages>(async () => {}) });

test("xóa tin của mình kèm tệp ảnh", async () => {
  const deps = setup();
  expect(await removeListing(deps, { id: "an", role: "landlord" }, "tin")).toBe("removed");
  expect(deps.own.remove).toHaveBeenCalledWith("an", "tin");
  expect(deps.removeImages).toHaveBeenCalledWith(["anh"]);
});

test("khách và người thuê không xóa được", async () => {
  const deps = setup();
  expect(await removeListing(deps, null, "tin")).toBe("sign_in");
  expect(await removeListing(deps, { id: "x", role: "renter" }, "tin")).toBe("wrong_role");
  expect(deps.own.remove).not.toHaveBeenCalled();
  expect(deps.removeImages).not.toHaveBeenCalled();
});
