import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, primaryButton } from "../empty-state";
import { getSavedListings } from "@/core/listings/get-saved-listings";
import type { SavedChange } from "@/core/listings/saved-changes";
import { getContainer, getFavorites } from "@/server/container";
import { ActionButton } from "../action-button";
import { formatDate, formatVnd } from "../labels";
import { ListingCard } from "../listing-card";
import { AccountPage, PageHeader } from "../page-shell";
import { requirePage } from "../require-page";
import { markSavedSeenAction, removeSavedAction } from "./actions";
import { UNSAVE_WARNING } from "../unsave-warning";
import { CompareCheckbox, ComparePicker } from "./compare-picker";
import { NoteForm } from "./note-form";

export const metadata: Metadata = { title: "Tin đã lưu | Phòng trọ TP.HCM" };

export default async function SavedPage() {
  const user = await requirePage("/tin-da-luu");
  const { items, gone, changes } = await getSavedListings({ ...getContainer(), favorites: getFavorites() }, user.id);
  return (
    <AccountPage page="/tin-da-luu" role={user.role}>
      <PageHeader title="Tin đã lưu">
        {items.length + gone.length > 0 && (items.length === 0 ? "Các tin bạn lưu đều không còn hiển thị." : `Có ${items.length} phòng còn hiển thị, mới lưu ở trên.`)}
      </PageHeader>
      {items.length + gone.length === 0 && (
        <EmptyState icon="heart" title="Bạn chưa lưu tin nào">
          <p className="text-muted">Bấm hình trái tim ở phòng bạn thích để xem lại sau.</p>
          <Link href="/" className={primaryButton}>Tìm phòng</Link>
        </EmptyState>
      )}
      {changes > 0 && (
        <div className="mt-4 max-w-xl rounded-2xl bg-tint p-4">
          <p className="font-semibold text-brand">Có {changes} tin đã lưu vừa đổi giá hoặc đổi tình trạng</p>
          <div className="-mx-3 -mb-3"><ActionButton action={markSavedSeenAction} label="Đã xem các thay đổi" name="của tin đã lưu" pendingText="Đang ghi nhận…" /></div>
        </div>
      )}
      {items.length > 0 && <h2 className="sr-only">Phòng còn hiển thị</h2>}
      <ComparePicker>
        <ul className="mt-6 grid gap-x-6 gap-y-10 empty:hidden sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <ListingCard key={item.id} listing={item} showViewed={false} note={item.change && <ChangeNote change={item.change} rent={item.monthlyRent} />}>
              {items.length > 1 && <CompareCheckbox id={item.id} title={item.title} />}
              <NoteForm id={item.id} title={item.title} note={item.note} />
            </ListingCard>
          ))}
        </ul>
      </ComparePicker>
      {gone.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold tracking-tight">Không còn hiển thị</h2>
          <ul className="mt-4 grid gap-4 xl:grid-cols-2">
            {gone.map(({ id, savedAt, rentedTitle, isNews, note }) => (
              <li key={id} className="flex items-center justify-between gap-2 card min-w-0 py-3 pr-2 pl-5">
                <div className="min-w-0">
                  <p className="break-words font-medium">{rentedTitle ?? "Tin đã ẩn hoặc đang được sửa"}</p>
                  {note && <p className="whitespace-pre-line break-words text-sm">Ghi chú của bạn: {note}</p>}
                  <p className="text-sm text-muted">{rentedTitle && <span className={isNews ? "font-semibold text-red-700" : undefined}>{isNews ? "Vừa được cho thuê. " : "Đã cho thuê. "}</span>}Lưu ngày {formatDate(savedAt)}</p>
                </div>
                <div className="shrink-0"><ActionButton action={removeSavedAction.bind(null, id)} label="Bỏ lưu" name={rentedTitle ?? `tin lưu ngày ${formatDate(savedAt)}`} pendingText="Đang bỏ…" danger confirmText={note ? UNSAVE_WARNING : undefined} /></div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </AccountPage>
  );
}

function ChangeNote({ change, rent }: { change: SavedChange; rent: number }) {
  if (change.kind !== "rent") return <p className="mt-1 text-sm font-semibold text-brand">Còn phòng trở lại</p>;
  const isCheaper = rent < change.before;
  return (
    <p className={`mt-1 text-sm font-semibold ${isCheaper ? "text-brand" : "text-red-700"}`}>
      {isCheaper ? "Giảm" : "Tăng"} {formatVnd(Math.abs(rent - change.before))}, trước là {formatVnd(change.before)}
    </p>
  );
}
