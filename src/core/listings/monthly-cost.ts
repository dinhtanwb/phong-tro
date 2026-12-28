import type { FeeUnit, ListingFee } from "./fees";

export type Usage = { kwh: number; m3: number; people: number; vehicles: number };

const quantityOf: Record<FeeUnit, (usage: Usage) => number> = {
  per_kwh: (usage) => usage.kwh,
  per_m3: (usage) => usage.m3,
  per_person: (usage) => usage.people,
  per_vehicle: (usage) => usage.vehicles,
  per_month: () => 1,
};

const usageKeyOf: Partial<Record<FeeUnit, keyof Usage>> = {
  per_kwh: "kwh", per_m3: "m3", per_person: "people", per_vehicle: "vehicles",
};

/** Tổng = tiền phòng + các khoản phí theo mức dùng. Không gồm tiền cọc. */
export function monthlyCost(rent: number, fees: ListingFee[], usage: Usage) {
  const lines = fees.map((fee) => ({ type: fee.type, total: fee.amount * quantityOf[fee.unit](usage) }));
  return { lines, total: lines.reduce((sum, line) => sum + line.total, rent) };
}

/** Chỉ hỏi những mức dùng làm thay đổi tổng tiền của phòng này. */
export function usageNeeded(fees: ListingFee[]): (keyof Usage)[] {
  return [...new Set(fees.filter((fee) => fee.amount > 0).flatMap((fee) => usageKeyOf[fee.unit] ?? []))];
}

/** Số tiền trả lúc dọn vào: tháng đầu và tiền cọc. */
export const moveInCost = (rent: number, deposit: number) => rent + deposit;
