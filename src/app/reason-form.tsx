"use client";

import { startTransition, useActionState, useId, useState } from "react";
import { FormError, SubmitButton } from "./form-parts";

/** Việc nặng tay phải ghi lý do: ẩn tin, khóa tài khoản. `action` trả về câu báo lỗi, hoặc chuỗi trống nếu xong. */
export function ReasonForm({ action, title, hint, maxLength, submitText, pendingText }: {
  action: (reason: string) => Promise<string>; title: string; hint: string; maxLength: number; submitText: string; pendingText: string;
}) {
  const id = useId();
  const [reason, setReason] = useState("");
  const [error, run, isPending] = useActionState(() => action(reason), "");
  return (
    <details>
      <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-red-700 underline underline-offset-4">{title}</summary>
      {/* Không dùng `action`: React sẽ xóa trắng form sau mỗi lần gửi, kể cả khi có lỗi. */}
      <form onSubmit={(event) => { event.preventDefault(); startTransition(run); }} className="grid gap-3 pb-3">
        <div>
          <label htmlFor={id} className="text-sm font-medium">Lý do</label>
          <textarea
            id={id} required rows={3} maxLength={maxLength} value={reason} onChange={(event) => setReason(event.target.value)} aria-describedby={`${id}-goi-y`}
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-3 text-base text-ink"
          />
          <p id={`${id}-goi-y`} className="mt-1 text-sm text-muted">{hint}</p>
        </div>
        {error && <FormError>{error}</FormError>}
        <SubmitButton isPending={isPending} pendingText={pendingText} danger>{submitText}</SubmitButton>
      </form>
    </details>
  );
}
