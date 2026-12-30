import { expect, test } from "vitest";
import { bestOf, compareListings } from "@/core/listings/compare-listings";
import type { ListingRepository } from "@/core/listings/ports";
import type { ListingDetail } from "@/core/listings/types";

const detail = (id: string) => ({
  id, monthlyRent: 3_000_000, deposit: 1_000_000, imageKeys: ["anh"], landlordName: "An", landlordPhone: null, landlordPhoneVerified: false, isSample: false,
  fees: [{ type: "electricity", unit: "per_kwh", amount: 4000 }, { type: "water", unit: "per_person", amount: 100_000 }, { type: "parking", unit: "per_vehicle", amount: 50_000 }],
}) as unknown as ListingDetail;
const deps = {
  listings: { findPublishedById: async (id: string) => (id === "mat" ? null : detail(id)) } as ListingRepository,
  images: { toPublicUrl: (key: string) => `/x/${key}` },
};

test("tối đa 3 phòng, bỏ trùng, giữ thứ tự, tính cùng một mức dùng", async () => {
  const { items, missing } = await compareListings(deps, ["b", "a", "b", "c", "d"]);
  expect(items.map(({ id }) => id)).toEqual(["b", "a", "c"]);
  expect(missing).toBe(0);
  expect(items[0]).toMatchObject({ monthlyTotal: 3_550_000, moveIn: 4_000_000, imageUrls: ["/x/anh"] });
  expect(items[0]).not.toHaveProperty("landlordPhone");
});

test("tin không còn hiển thị thì bỏ qua và báo số lượng", async () => {
  const { items, missing } = await compareListings(deps, ["a", "mat"]);
  expect([items.length, missing]).toEqual([1, 1]);
  expect(await compareListings(deps, [])).toEqual({ items: [], missing: 0 });
});

test("nêu giá trị tốt nhất, bằng nhau hết thì thôi", () => {
  expect(bestOf([3, 1, 2], "low")).toEqual([1]);
  expect(bestOf([3, 1, 3], "high")).toEqual([0, 2]);
  expect(bestOf([2, 2], "low")).toEqual([]);
});
