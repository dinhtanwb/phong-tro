"use client";

import { useState } from "react";
import type { ListingFee } from "@/core/listings/fees";
import { monthlyCost, usageNeeded, type Usage } from "@/core/listings/monthly-cost";
import { feeLabels, formatVnd } from "../../labels";

const usageLabels: Record<keyof Usage, string> = {
  kwh: "Số điện (kWh)",
  m3: "Lượng nước (m³)",
  people: "Số người ở",
  vehicles: "Số xe gửi",
};

export function CostCalculator({ rent, fees, maxOccupants }: { rent: number; fees: ListingFee[]; maxOccupants: number }) {
  // Giữ dạng chuỗi để người dùng xóa trống ô rồi gõ lại được.
  const [inputs, setInputs] = useState<Record<keyof Usage, string>>({ kwh: "100", m3: "4", people: "1", vehicles: "1" });
  const limits: Usage = { kwh: 2000, m3: 100, people: maxOccupants, vehicles: 10 };
  const read = (key: keyof Usage) => Math.min(Math.max(Math.trunc(Number(inputs[key])) || 0, 0), limits[key]);
  const usage: Usage = { kwh: read("kwh"), m3: read("m3"), people: read("people"), vehicles: read("vehicles") };
  const { lines, total } = monthlyCost(rent, fees, usage);

  return (
    <div className="max-w-md rounded-lg border border-line bg-white p-4 sm:p-5">
      <div className="grid grid-cols-2 gap-4">
        {usageNeeded(fees).map((key) => (
          <label key={key} className="text-sm font-medium">
            {usageLabels[key]}
            <input
              type="number" inputMode="numeric" min={0} max={limits[key]} step={1} value={inputs[key]}
              onChange={(event) => setInputs({ ...inputs, [key]: event.target.value })}
              // Đưa ô nhập về đúng con số đang dùng để tính.
              onBlur={() => setInputs({ ...inputs, [key]: String(usage[key]) })}
              className="mt-1 h-12 w-full rounded-lg border border-line px-3 text-base"
            />
          </label>
        ))}
      </div>
      <dl className="mt-4 space-y-2 border-t border-line pt-4">
        <CostLine label="Tiền phòng" amount={rent} />
        {lines.map((line) => <CostLine key={line.type} label={feeLabels[line.type]} amount={line.total} />)}
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3 font-bold">
          <dt>Tổng mỗi tháng</dt>
          <dd aria-live="polite" className="text-xl text-brand">{formatVnd(total)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-muted">Số tiền ước tính theo mức dùng bạn nhập, chưa gồm tiền cọc.</p>
    </div>
  );
}

function CostLine({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd>{formatVnd(amount)}</dd>
    </div>
  );
}
