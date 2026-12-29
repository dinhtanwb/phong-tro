import { expect, test, vi } from "vitest";
import { checkRent, type RentGroup } from "@/core/listings/check-rent";
import type { ReviewStore } from "@/core/listings/ports";

const listing = { id: "tin", roomType: "room" as const, ward: "Phường A", areaSqm: 20, monthlyRent: 3_000_000 };
const group = (total: number, median = 3_000_000): RentGroup => ({ total, samples: 1, median });
const fake = (ward: RentGroup, city: RentGroup) => ({ comparableRents: vi.fn<ReviewStore["comparableRents"]>(async () => ({ ward, city })) });

test("so trong phường nếu đủ tin, không thì so cả thành phố, ít quá thì thôi", async () => {
  const reviews = fake(group(5), group(100, 9_000_000));
  expect(await checkRent(reviews, listing)).toEqual({ total: 5, samples: 1, median: 3_000_000, scope: "ward", verdict: "normal" });
  expect(reviews.comparableRents).toHaveBeenCalledWith({ exceptId: "tin", roomType: "room", ward: "Phường A", minArea: 14, maxArea: 26 });
  await checkRent(reviews, { ...listing, areaSqm: 25 });
  expect(reviews.comparableRents).toHaveBeenLastCalledWith(expect.objectContaining({ minArea: 18, maxArea: 32 }));
  expect(await checkRent(fake(group(4), group(5)), listing)).toMatchObject({ scope: "city" });
  expect(await checkRent(fake(group(0, 0), group(4)), listing)).toBeNull();
});

test.each([[300_000, "low"], [1_499_999, "low"], [1_500_000, "normal"], [6_000_000, "normal"], [6_000_001, "high"], [30_000_000, "high"]])("giá %i so với 3 triệu là %s", async (monthlyRent, verdict) => {
  expect(await checkRent(fake(group(9), group(9)), { ...listing, monthlyRent })).toMatchObject({ verdict });
});
