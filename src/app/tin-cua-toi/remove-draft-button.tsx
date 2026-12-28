"use client";

import { useActionState } from "react";
import { removeDraftAction } from "./actions";

export function RemoveDraftButton({ id, title }: { id: string; title: string }) {
  const [error, remove, isRemoving] = useActionState(() => removeDraftAction(id), "");
  return (
    <form action={remove} onSubmit={(event) => { if (!window.confirm(`Xóa bản nháp "${title}"? Không khôi phục được.`)) event.preventDefault(); }}>
      <button disabled={isRemoving} aria-label={`Xóa bản nháp ${title}`} className="min-h-12 cursor-pointer px-3 font-medium text-red-700 hover:underline disabled:opacity-60">
        {isRemoving ? "Đang xóa…" : "Xóa"}
      </button>
      <p role="alert" className="text-sm text-red-700 empty:hidden">{error}</p>
    </form>
  );
}
