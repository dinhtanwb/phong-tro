import type { Metadata } from "next";
import Link from "next/link";
import { getSavedListings } from "@/core/listings/get-saved-listings";
import { getContainer, getFavorites } from "@/server/container";
import { ActionButton } from "../action-button";
import { formatDate } from "../labels";
import { ListingCard } from "../listing-card";
import { requirePage } from "../require-page";
import { removeSavedAction } from "./actions";

export const metadata: Metadata = { title: "Tin đã lưu | Phòng trọ TP.HCM" };

export default async function SavedPage() {
  const user = await requirePage("/tin-da-luu");
  const { items, gone } = await getSavedListings({ ...getContainer(), favorites: getFavorites() }, user.id);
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
      <ul className="mt-6 grid gap-x-5 gap-y-8 empty:hidden sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => <ListingCard key={item.id} listing={item} showViewed={false} />)}
      </ul>
      {gone.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold">Không còn hiển thị</h2>
          <ul className="mt-3 grid max-w-xl gap-3">
            {gone.map(({ id, savedAt, rentedTitle }) => (
              <li key={id} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-white py-2 pr-1 pl-4">
                <div className="min-w-0">
                  <p className="break-words font-medium">{rentedTitle ?? "Tin đã ẩn hoặc đang được sửa"}</p>
                  <p className="text-sm text-muted">{rentedTitle && "Đã cho thuê. "}Lưu ngày {formatDate(savedAt)}</p>
                </div>
                <div className="shrink-0"><ActionButton action={removeSavedAction.bind(null, id)} label="Bỏ lưu" name={rentedTitle ?? `tin lưu ngày ${formatDate(savedAt)}`} pendingText="Đang bỏ…" danger /></div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
