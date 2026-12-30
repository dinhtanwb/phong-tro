"use client";

import type { ReactNode } from "react";
import type { DraftErrorField } from "@/core/listings/draft-errors";
import { parseMoney } from "@/core/listings/parse-number";
import { formatNumber } from "../../labels";
import { FieldShell } from "./fields";

/** Rời khỏi ô thì thêm dấu chấm ngăn cách, để thấy ngay nếu gõ thừa hoặc thiếu số 0. */
export function MoneyField({ defaultValue, ...shell }: { label: string; name: DraftErrorField; hint?: ReactNode; optional?: boolean; defaultValue: string }) {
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
