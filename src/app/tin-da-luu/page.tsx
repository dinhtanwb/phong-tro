import type { Metadata } from "next";
import Link from "next/link";
import { getSavedListings } from "@/core/listings/get-saved-listings";
import type { SavedChange } from "@/core/listings/saved-changes";
import { getContainer, getFavorites } from "@/server/container";
import { ActionButton } from "../action-button";
import { formatDate, formatVnd } from "../labels";
import { ListingCard } from "../listing-card";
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
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Tin đã lưu</h1>
      {items.length + gone.length === 0 ? (
        <>
          <p className="mt-2 text-muted">Bạn chưa lưu tin nào. Bấm hình trái tim ở phòng bạn thích để xem lại sau.</p>
          <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Tìm phòng</Link>
        </>
      ) : (
        <p className="mt-2 text-muted">{items.length === 0 ? "Các tin bạn lưu đều không còn hiển thị." : `Có ${items.length} phòng còn hiển thị, mới lưu ở trên.`}</p>
      )}
      {changes > 0 && (
        <div className="mt-4 max-w-xl rounded-lg border border-brand bg-white p-4">
          <p className="font-semibold text-brand">Có {changes} tin đã lưu vừa đổi giá hoặc đổi tình trạng</p>
          <div className="-mx-3 -mb-3"><ActionButton action={markSavedSeenAction} label="Đã xem các thay đổi" name="của tin đã lưu" pendingText="Đang ghi nhận…" /></div>
        </div>
      )}
      <ComparePicker>
        <ul className="mt-6 grid gap-x-5 gap-y-8 empty:hidden sm:grid-cols-2 lg:grid-cols-3">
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
          <h2 className="text-lg font-bold">Không còn hiển thị</h2>
          <ul className="mt-3 grid max-w-xl gap-3">
            {gone.map(({ id, savedAt, rentedTitle, isNews, note }) => (
              <li key={id} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-white py-2 pr-1 pl-4">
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
    </main>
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
