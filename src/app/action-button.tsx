"use client";

import { useActionState } from "react";
import { LockableButton } from "./lockable-button";

/** Nút chạy một việc trên máy chủ. `action` trả về câu báo lỗi, hoặc chuỗi trống nếu xong. */
export function ActionButton({ action, label, name, pendingText, confirmText, danger = false }: {
  action: () => Promise<string>; label: string;
  /** Tên tin, để trình đọc màn hình phân biệt các nút giống nhau. */
  name: string;
  pendingText: string; confirmText?: string; danger?: boolean;
}) {
  const [error, run, isPending] = useActionState(() => action(), "");
  return (
    <form action={run} onSubmit={(event) => { if (confirmText && !window.confirm(confirmText)) event.preventDefault(); }}>
      <LockableButton isLocked={isPending} aria-label={`${label} ${name}`} className={`min-h-12 cursor-pointer px-3 font-semibold underline-offset-4 hover:underline aria-disabled:opacity-60 ${danger ? "text-red-700" : "text-ink"}`}>
        {isPending ? pendingText : label}
      </LockableButton>
      <p role="alert" className="px-3 pb-2 text-sm text-red-700 empty:hidden">{error}</p>
    </form>
  );
}
