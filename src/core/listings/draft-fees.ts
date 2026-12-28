import type { DraftValues } from "./draft";
import { FEE_TYPES, FEE_UNIT_CHOICES, FREE, type ListingFee } from "./fees";
import { parseMoney } from "./parse-number";

/** Các khoản phí đã ghi đủ. Chưa chọn cách tính, thiếu đơn giá hoặc cách tính không hợp với loại phí thì bỏ qua. */
export function draftFees(values: DraftValues): ListingFee[] {
  return FEE_TYPES.flatMap((type) => {
    const choices = FEE_UNIT_CHOICES[type];
    if (values[`${type}Unit`] === FREE) return [{ type, unit: choices[0], amount: 0 }];
    const unit = choices.find((choice) => choice === values[`${type}Unit`]);
    const amount = parseMoney(values[`${type}Amount`]);
    return unit && amount !== null ? [{ type, unit, amount }] : [];
  });
}
