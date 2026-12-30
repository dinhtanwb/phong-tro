"use client";

import { startTransition, useActionState, useId, useState } from "react";
import { MAX_REPORT_NOTE_LENGTH, REPORT_OUTCOMES, type ReportOutcome } from "@/core/listings/close-reports";
import { FormError, SubmitButton } from "../form-parts";
import { closeReportsAction } from "./actions";

const outcomeLabels: Record<ReportOutcome, string> = { resolved: "Có vi phạm, đã xử lý", dismissed: "Không thấy vi phạm" };

export function CloseForm({ ids }: { ids: string[] }) {
  const formId = useId();
  const [outcome, setOutcome] = useState("");
  const [note, setNote] = useState("");
  const [error, close, isPending] = useActionState(() => closeReportsAction(ids, { outcome, note }), "");
  return (
    <details>
      <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Đóng {ids.length > 1 ? `${ids.length} báo cáo` : "báo cáo"}</summary>
      {/* Không dùng `action`: React sẽ xóa trắng form sau mỗi lần gửi, kể cả khi có lỗi. */}
      <form onSubmit={(event) => { event.preventDefault(); startTransition(close); }} className="grid gap-3 pb-2">
        <fieldset>
          <legend className="text-sm font-medium">Kết quả</legend>
          {REPORT_OUTCOMES.map((value) => (
            <label key={value} className="flex min-h-12 cursor-pointer items-center gap-3">
              <input type="radio" name={`${formId}-ket-qua`} value={value} checked={outcome === value} onChange={() => setOutcome(value)} className="size-5 accent-brand" />
              {outcomeLabels[value]}
            </label>
          ))}
        </fieldset>
        <div>
          <label htmlFor={`${formId}-ghi-chu`} className="text-sm font-medium">Ghi chú (không bắt buộc)</label>
          <textarea
            id={`${formId}-ghi-chu`} rows={2} maxLength={MAX_REPORT_NOTE_LENGTH} value={note} onChange={(event) => setNote(event.target.value)} aria-describedby={`${formId}-goi-y`}
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-3 text-base text-ink"
          />
          <p id={`${formId}-goi-y`} className="mt-1 text-sm text-muted">Người báo cáo đọc được ghi chú này.</p>
        </div>
        {error && <FormError>{error}</FormError>}
        <SubmitButton isPending={isPending} pendingText="Đang đóng…">Xác nhận đóng</SubmitButton>
      </form>
    </details>
  );
}
