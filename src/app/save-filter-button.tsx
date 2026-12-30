"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveFilterAction } from "./bo-loc-da-luu/actions";
import { LockableButton } from "./lockable-button";

/** Đặt `key` là chuỗi bộ lọc, để đổi điều kiện thì thông báo cũ mất đi. */
export function SaveFilterButton({ query, name }: { query: string; name: string }) {
  const router = useRouter();
  const [state, setState] = useState<"saved" | { error: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function save() {
    setState(null);
    startTransition(async () => {
      const result = await saveFilterAction(query, name).catch(() => ({ error: "Chưa lưu được. Bạn kiểm tra mạng rồi thử lại." }));
      if (result === "sign_in") router.push(`/dang-nhap?tiep=${encodeURIComponent(`/?${query}`)}`);
      else setState(result === "done" ? "saved" : result);
    });
  }

  if (state === "saved") {
    return <p role="status" className="inline-flex min-h-11 flex-wrap items-center gap-x-2 text-sm">Đã lưu bộ lọc. <Link href="/bo-loc-da-luu" className="font-semibold text-ink underline underline-offset-4 hover:text-brand">Xem bộ lọc đã lưu</Link></p>;
  }
  return (
    <div>
      <LockableButton type="button" onClick={save} isLocked={isPending} className="min-h-11 cursor-pointer rounded-lg border border-ink bg-white px-4 text-sm font-semibold text-ink hover:bg-paper aria-disabled:opacity-60">
        {isPending ? "Đang lưu…" : "Lưu bộ lọc này"}
      </LockableButton>
      <p role="alert" className="mt-1 text-sm font-medium text-red-700 empty:hidden">{state?.error}</p>
    </div>
  );
}
