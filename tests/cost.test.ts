import { expect, test } from "vitest";
import type { ListingFee } from "@/core/listings/fees";
import { monthlyCost, moveInCost, usageNeeded } from "@/core/listings/monthly-cost";

const fees: ListingFee[] = [
  { type: "electricity", unit: "per_kwh", amount: 3_500 },
  { type: "water", unit: "per_person", amount: 100_000 },
  { type: "parking", unit: "per_vehicle", amount: 0 },
  { type: "internet", unit: "per_month", amount: 50_000 },
];

test("tổng gồm tiền phòng và phí theo mức dùng", () => {
  const { lines, total } = monthlyCost(3_000_000, fees, { kwh: 100, m3: 99, people: 2, vehicles: 3 });
  expect(lines.map((line) => line.total)).toEqual([350_000, 200_000, 0, 50_000]);
  expect(total).toBe(3_600_000);
});

test("nước tính theo m³ thì dùng lượng nước, không dùng số người", () => {
  const water: ListingFee[] = [{ type: "water", unit: "per_m3", amount: 20_000 }];
  expect(monthlyCost(0, water, { kwh: 0, m3: 5, people: 4, vehicles: 0 }).total).toBe(100_000);
});

test("chỉ hỏi mức dùng có ảnh hưởng tới tổng tiền", () => {
  expect(usageNeeded(fees)).toEqual(["kwh", "people"]);
});

test("tiền khi dọn vào gồm tháng đầu và tiền cọc", () => {
  expect(moveInCost(3_000_000, 3_000_000)).toBe(6_000_000);
  expect(moveInCost(3_000_000, 0)).toBe(3_000_000);
});
