"use client";

import { useActionState } from "react";
import { submitDraftAction } from "./actions";
import { LockableButton } from "../../../../lockable-button";

export function SubmitForm({ id, disabled }: { id: string; disabled: boolean }) {
  const [error, submit, isSending] = useActionState(() => submitDraftAction(id), "");
  return (
    <form action={submit}>
      <LockableButton isLocked={disabled || isSending} className="h-12 w-full rounded-lg bg-brand px-3 font-semibold text-white aria-disabled:opacity-60">
        {isSending ? "Đang gửi…" : "Gửi duyệt"}
      </LockableButton>
      <p role="alert" className="mt-1 text-sm font-medium text-red-700 empty:hidden">{error}</p>
    </form>
  );
}
