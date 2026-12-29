"use client";

import { useActionState } from "react";
import { sendVerificationAction } from "./actions";
import { LockableButton } from "../lockable-button";

export function VerifyEmailNotice() {
  const [message, action, isPending] = useActionState(sendVerificationAction, "");
  return (
    <form action={action} className="mt-4 rounded-lg border border-line bg-white p-4">
      <p className="font-medium">Email chưa được xác nhận</p>
      <p className="mt-1 text-sm text-muted">Mở liên kết trong thư đã gửi tới email của bạn. Không thấy thư thì xem mục thư rác.</p>
      <LockableButton isLocked={isPending} className="mt-2 min-h-12 cursor-pointer font-semibold text-brand underline aria-disabled:opacity-60">
        {isPending ? "Đang gửi…" : "Gửi lại thư xác nhận"}
      </LockableButton>
      <p role="status" className="text-sm font-medium empty:hidden">{message}</p>
    </form>
  );
}
