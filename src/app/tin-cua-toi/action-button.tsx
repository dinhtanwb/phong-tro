"use client";

import { useActionState } from "react";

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
      <button disabled={isPending} aria-label={`${label} ${name}`} className={`min-h-12 cursor-pointer px-3 font-medium hover:underline disabled:opacity-60 ${danger ? "text-red-700" : "text-brand"}`}>
        {isPending ? pendingText : label}
      </button>
      <p role="alert" className="px-3 pb-2 text-sm text-red-700 empty:hidden">{error}</p>
    </form>
  );
}
