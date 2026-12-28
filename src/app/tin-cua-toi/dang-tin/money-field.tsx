"use client";

import type { ReactNode } from "react";
import type { DraftTextField } from "@/core/listings/draft";
import { parseMoney } from "@/core/listings/parse-number";
import { formatNumber } from "../../labels";
import { FieldShell } from "./fields";

/** Rời khỏi ô thì thêm dấu chấm ngăn cách, để thấy ngay nếu gõ thừa hoặc thiếu số 0. */
export function MoneyField({ defaultValue, ...shell }: { label: string; name: DraftTextField; hint?: ReactNode; defaultValue: string }) {
  return (
    <FieldShell {...shell}>
      {(props) => (
        <input
          {...props} type="text" inputMode="numeric" autoComplete="off" defaultValue={defaultValue}
          onBlur={({ target }) => {
            const amount = parseMoney(target.value);
            if (amount !== null) target.value = formatNumber(amount);
          }}
        />
      )}
    </FieldShell>
  );
}
