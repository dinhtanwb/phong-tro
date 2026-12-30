import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, primaryButton } from "../empty-state";
import { getSavedFilters } from "@/core/listings/saved-filters";
import { getContainer, getSavedFilterStore } from "@/server/container";
import { Icon } from "../icons";
import { ActionButton } from "../action-button";
import { formatDate, formatNumber } from "../labels";
import { AccountPage, PageHeader } from "../page-shell";
import { requirePage } from "../require-page";
import { removeFilterAction } from "./actions";

export const metadata: Metadata = { title: "Bộ lọc đã lưu | Phòng trọ TP.HCM" };

export default async function SavedFiltersPage() {
  const user = await requirePage("/bo-loc-da-luu");
  const saved = await getSavedFilters({ listings: getContainer().listings, savedFilters: getSavedFilterStore() }, user.id);
  return (
    <AccountPage page="/bo-loc-da-luu" role={user.role}>
      <PageHeader title="Bộ lọc đã lưu">{saved.length > 0 && "Bấm vào một bộ lọc để xem các phòng đang khớp."}</PageHeader>
      {saved.length === 0 && (
        <EmptyState icon="filter" title="Bạn chưa lưu bộ lọc nào">
          <p className="text-muted">Chọn điều kiện ở trang tìm phòng rồi bấm “Lưu bộ lọc này”.</p>
          <Link href="/" className={primaryButton}>Tìm phòng</Link>
        </EmptyState>
      )}
      <ul className="mt-6 grid gap-4 empty:hidden xl:grid-cols-2">
        {saved.map(({ id, name, query, total, createdAt }) => (
          <li key={id} className="card flex min-w-0 items-center gap-3 py-2 pr-2 pl-5">
            <Icon name="search" className="size-6" />
            <Link href={`/?${query}`} className="min-w-0 flex-1 py-3 hover:text-brand">
              <span className="block break-words font-semibold">{name}</span>
              <span className="block text-sm text-muted">{total > 0 ? `${formatNumber(total)} phòng đang khớp` : "Chưa có phòng nào khớp"}, lưu ngày {formatDate(createdAt)}</span>
            </Link>
            <ActionButton action={removeFilterAction.bind(null, id)} label="Xóa" name={`bộ lọc ${name}`} pendingText="Đang xóa…" danger />
          </li>
        ))}
      </ul>
    </AccountPage>
  );
}
