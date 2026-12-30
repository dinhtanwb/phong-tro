"use client";

import Link from "next/link";
import { createContext, use, useState } from "react";
import { MAX_COMPARE, MIN_COMPARE } from "@/core/listings/compare-listings";

const Picked = createContext<{ ids: string[]; toggle: (id: string) => void }>({ ids: [], toggle: () => {} });

/** Bao quanh danh sách tin. Thanh so sánh chỉ hiện khi đã chọn ít nhất một phòng. */
export function ComparePicker({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const toggle = (id: string) => setIds((current) => (current.includes(id) ? current.filter((other) => other !== id) : [...current, id].slice(0, MAX_COMPARE)));
  return (
    <Picked value={{ ids, toggle }}>
      {children}
      {ids.length > 0 && (
        <div className="bottom-bar sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white px-4 py-3">
          <p role="status" className="text-sm">
            {ids.length < MIN_COMPARE ? "Chọn thêm ít nhất 1 phòng." : `Đã chọn ${ids.length} phòng${ids.length === MAX_COMPARE ? ", tối đa rồi." : "."}`}
          </p>
          {ids.length >= MIN_COMPARE && (
            <Link href={`/so-sanh?${new URLSearchParams(ids.map((id) => ["id", id]))}`} className="inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">So sánh</Link>
          )}
        </div>
      )}
    </Picked>
  );
}

export function CompareCheckbox({ id, title }: { id: string; title: string }) {
  const { ids, toggle } = use(Picked);
  const isPicked = ids.includes(id);
  const isFull = !isPicked && ids.length >= MAX_COMPARE;
  return (
    <label className={`inline-flex min-h-12 items-center gap-2 pr-3 font-medium ${isFull ? "text-muted" : "cursor-pointer"}`}>
      <input type="checkbox" checked={isPicked} disabled={isFull} onChange={() => toggle(id)} aria-label={`So sánh ${title}`} className="size-5 accent-brand" />
      So sánh
    </label>
  );
}
