import { expect, test } from "vitest";
import { cleanDraft } from "@/core/listings/draft";
import { draftFees } from "@/core/listings/draft-fees";

test("đổi các ô phí thành danh sách phí", () => {
  const values = cleanDraft({
    electricityUnit: "per_kwh", electricityAmount: "3.500",
    waterUnit: "mien_phi", waterAmount: "999",
    parkingUnit: "", internetUnit: "per_month", internetAmount: "",
    serviceUnit: "per_kwh", serviceAmount: "1000",
  });
  expect(draftFees(values)).toEqual([
    { type: "electricity", unit: "per_kwh", amount: 3500 },
    { type: "water", unit: "per_m3", amount: 0 },
  ]);
});
