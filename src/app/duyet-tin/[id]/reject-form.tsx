"use client";

import { useActionState } from "react";
import { MAX_REJECTION_REASON_LENGTH } from "@/core/listings/reject-listing";
import { FormError, SubmitButton, useFocusInvalid } from "../../form-parts";
import { rejectListingAction, type RejectState } from "./actions";

const INITIAL: RejectState = { attempt: 0, reason: "" };

export function RejectForm({ id, seen }: { id: string; seen: number }) {
  const [state, reject, isPending] = useActionState(rejectListingAction.bind(null, id, seen), INITIAL);
  const formRef = useFocusInvalid(state.attempt);
  return (
    <details>
      <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-red-700 underline underline-offset-4">Từ chối tin</summary>
      <form ref={formRef} action={reject} className="grid gap-3 pb-3">
        <div>
          <label htmlFor="ly-do" className="text-sm font-medium">Lý do từ chối</label>
          <textarea
            id="ly-do" name="reason" required rows={3} maxLength={MAX_REJECTION_REASON_LENGTH} defaultValue={state.reason}
            aria-invalid={state.reasonError !== undefined} aria-describedby="ly-do-ghi-chu"
            className={`mt-1 w-full rounded-lg border bg-white px-3 py-3 text-base text-ink ${state.reasonError ? "border-red-700" : "border-line"}`}
          />
          <p id="ly-do-ghi-chu" className={`mt-1 text-sm ${state.reasonError ? "font-medium text-red-700" : "text-muted"}`}>
            {state.reasonError ?? "Ghi rõ chỗ chủ trọ cần sửa, ví dụ: ảnh mờ, giá chưa đúng."}
          </p>
        </div>
        {state.error && <FormError>{state.error}</FormError>}
        <SubmitButton isPending={isPending} pendingText="Đang từ chối…" danger>Xác nhận từ chối</SubmitButton>
      </form>
    </details>
  );
}
