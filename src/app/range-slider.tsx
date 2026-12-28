"use client";

import { useState } from "react";

type RangeSliderProps = {
  label: string;
  lowLabel: string;
  highLabel: string;
  lowName: string;
  highName: string;
  min: number | undefined;
  max: number | undefined;
  onChange: (min: number | undefined, max: number | undefined) => void;
  step: number;
  scaleMax: number;
  /** Phải đủ rộng để hai núm không chồng lên nhau trên màn hình 360px. */
  minGap: number;
  format: (value: number) => string;
};

/** Thanh kéo hai đầu. Đầu nào nằm sát mép thì không lọc phía đó. */
export function RangeSlider({
  label, lowLabel, highLabel, lowName, highName, min, max, onChange, step, scaleMax, minGap, format,
}: RangeSliderProps) {
  // Giá trị trên URL có thể cao hơn mức mặc định, khi đó nới thanh kéo ra và giữ nguyên trong lúc kéo.
  const needed = Math.max(scaleMax, Math.ceil(Math.max(min ?? 0, max ?? 0) / step) * step);
  const [limit, setLimit] = useState(needed);
  if (needed > limit) setLimit(needed);

  const low = min ?? 0;
  const high = max ?? limit;
  const change = (nextLow: number, nextHigh: number) =>
    onChange(nextLow > 0 ? nextLow : undefined, nextHigh < limit ? nextHigh : undefined);

  const summary =
    min !== undefined && max !== undefined ? `${format(min)} đến ${format(max)}`
    : min !== undefined ? `Từ ${format(min)}`
    : max !== undefined ? `Đến ${format(max)}`
    : "Bất kỳ";
  const percent = (value: number) => `${(value / limit) * 100}%`;

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="flex justify-between gap-3 text-sm">
        <span aria-hidden className="font-medium">{label}</span>
        <output className="font-semibold text-brand">{summary}</output>
      </div>
      <div className="range-slider relative mt-1 h-12">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand"
          style={{ left: percent(low), right: `calc(100% - ${percent(high)})` }}
        />
        <input
          type="range" aria-label={lowLabel} aria-valuetext={min !== undefined ? format(min) : "Không giới hạn"}
          min={0} max={limit} step={step} value={low}
          onChange={(event) => change(Math.min(Number(event.target.value), Math.max(0, high - minGap)), high)}
          // Hai đầu nằm sát mép phải thì đầu thấp phải ở trên, nếu không sẽ không kéo lại được.
          className={low > limit / 2 ? "z-10" : undefined}
        />
        <input
          type="range" aria-label={highLabel} aria-valuetext={max !== undefined ? format(max) : "Không giới hạn"}
          min={0} max={limit} step={step} value={high}
          onChange={(event) => change(low, Math.max(Number(event.target.value), Math.min(limit, low + minGap)))}
        />
      </div>
      {min !== undefined && <input type="hidden" name={lowName} value={min} />}
      {max !== undefined && <input type="hidden" name={highName} value={max} />}
    </fieldset>
  );
}
