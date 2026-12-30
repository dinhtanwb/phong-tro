"use client";

import { useState } from "react";
import type { DraftValues } from "@/core/listings/draft";
import { FEE_TYPES, FEE_UNIT_CHOICES, FREE, type FeeType } from "@/core/listings/fees";
import { feeLabels, feeUnitChoiceLabels } from "../../labels";
import { Section, SelectField } from "./fields";
import { MoneyField } from "./money-field";

export function FeeSection({ values }: { values: DraftValues }) {
  return (
    <Section id="phan-phi" title="Các loại phí">
      <p className="text-sm text-muted">Người thuê dựa vào đây để tính tổng tiền mỗi tháng. Điện và nước phải ghi, phí khác không có thì để trống.</p>
      {FEE_TYPES.map((type) => <FeeRow key={type} type={type} values={values} />)}
    </Section>
  );
}

function FeeRow({ type, values }: { type: FeeType; values: DraftValues }) {
  const [unit, setUnit] = useState(values[`${type}Unit`]);
  const hasAmount = unit !== "" && unit !== FREE;
  return (
    <div className="grid grid-cols-2 items-start gap-4">
      <SelectField label={feeLabels[type]} name={`${type}Unit`} defaultValue={unit} onChange={setUnit}>
        <option value="">Chọn cách tính</option>
        <option value={FREE}>Miễn phí</option>
        {FEE_UNIT_CHOICES[type].map((choice) => <option key={choice} value={choice}>{feeUnitChoiceLabels[choice]}</option>)}
      </SelectField>
      {hasAmount && <MoneyField label={`Đơn giá ${feeLabels[type].toLowerCase()} (đồng)`} name={`${type}Amount`} defaultValue={values[`${type}Amount`]} />}
    </div>
  );
}
