import type { Metadata } from "next";
import Link from "next/link";
import { getSavedFilters } from "@/core/listings/saved-filters";
import { getContainer, getSavedFilterStore } from "@/server/container";
import { ActionButton } from "../action-button";
import { formatDate, formatNumber } from "../labels";
import { requirePage } from "../require-page";
import { removeFilterAction } from "./actions";

export const metadata: Metadata = { title: "Bộ lọc đã lưu | Phòng trọ TP.HCM" };

export default async function SavedFiltersPage() {
  const user = await requirePage("/bo-loc-da-luu");
  const saved = await getSavedFilters({ listings: getContainer().listings, savedFilters: getSavedFilterStore() }, user.id);
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Bộ lọc đã lưu</h1>
      {saved.length === 0 ? (
        <>
          <p className="mt-2 text-muted">Bạn chưa lưu bộ lọc nào. Chọn điều kiện ở trang tìm phòng rồi bấm “Lưu bộ lọc này”.</p>
          <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Tìm phòng</Link>
        </>
      ) : <p className="mt-2 text-muted">Bấm vào một bộ lọc để xem các phòng đang khớp.</p>}
      <ul className="mt-4 grid gap-3 empty:hidden">
        {saved.map(({ id, name, query, total, createdAt }) => (
          <li key={id} className="flex items-center gap-2 rounded-lg border border-line bg-white pr-1 pl-4">
            <Link href={`/?${query}`} className="min-w-0 flex-1 py-3 hover:text-brand">
              <span className="block break-words font-semibold">{name}</span>
              <span className="block text-sm text-muted">{total > 0 ? `${formatNumber(total)} phòng đang khớp` : "Chưa có phòng nào khớp"}, lưu ngày {formatDate(createdAt)}</span>
            </Link>
            <ActionButton action={removeFilterAction.bind(null, id)} label="Xóa" name={`bộ lọc ${name}`} pendingText="Đang xóa…" danger />
          </li>
        ))}
      </ul>
    </main>
  );
}
