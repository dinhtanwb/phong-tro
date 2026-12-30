import type { Metadata } from "next";
import Link from "next/link";
import type { PlaceListings } from "@/core/listings/get-place-listings";
import { toQuery, type ListingFilters } from "@/core/listings/listing-filters";
import { CARD_GRID } from "./card-row";
import { ALLOW_INDEXING } from "./indexing";
import { ListingCard } from "./listing-card";
import { summaryOf } from "./place-summary";
import { pageMetadata } from "./share-metadata";

/** Trang chưa có phòng thì không đưa lên công cụ tìm kiếm, vì người bấm vào sẽ không thấy gì. */
export const placeMetadata = (page: { title: string; path: string }, listings: PlaceListings): Metadata => ({
  ...pageMetadata({ ...page, description: `${page.title}. ${summaryOf(listings)}`, imageUrls: listings.items.flatMap(({ coverImageUrl }) => coverImageUrl ?? []) }),
  robots: { index: ALLOW_INDEXING && listings.total > 0 },
});

/** Khung chung cho trang của một phường hoặc một trường. */
export function PlacePage({ title, note, filters, listings, children }: {
  title: string; note?: React.ReactNode; filters: ListingFilters; listings: PlaceListings; children?: React.ReactNode;
}) {
  const { total, items } = listings;
  const buttonStyle = "inline-flex min-h-12 items-center rounded-lg border px-5 font-semibold";
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="max-w-3xl text-2xl font-bold tracking-tight text-balance sm:text-3xl">{title}</h1>
      <p className="mt-2">{summaryOf(listings)}</p>
      {note && <p className="mt-1 text-muted">{note}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <Link href={total > 0 ? `/?${toQuery(filters)}` : "/"} className={`${buttonStyle} border-brand bg-brand text-white`}>{total > 0 ? "Lọc theo giá, tiện ích" : "Tìm phòng ở nơi khác"}</Link>
        {total > 0 && <Link href={`/?${toQuery({ ...filters, view: "ban_do" })}`} className={`${buttonStyle} border-ink bg-white text-ink hover:bg-paper`}>Xem trên bản đồ</Link>}
      </div>
      {items.length > 0 && <h2 className="sr-only">Danh sách phòng</h2>}
      {items.length > 0 && (
        <ul className={`mt-8 ${CARD_GRID}`}>
          {items.map((item) => <ListingCard key={item.id} listing={item} />)}
        </ul>
      )}
      {total > items.length && (
        <Link href={`/?${toQuery(filters, 2)}`} className={`${buttonStyle} mt-8 border-ink bg-white text-ink hover:bg-paper`}>Xem tiếp {total - items.length} phòng</Link>
      )}
      {children}
    </main>
  );
}

export function LinkSection({ title, note, links }: { title: string; note?: string; links: { href: string; label: string; detail?: string }[] }) {
  if (links.length === 0) return null;
  return (
    <section className="mt-10 border-t border-line pt-6">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      {note && <p className="text-sm text-muted">{note}</p>}
      <ul className="mt-3 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(({ href, label, detail }) => (
          <li key={href}>
            <Link href={href} className="flex min-h-12 items-center justify-between gap-4 border-b border-line py-2 font-medium hover:text-brand hover:underline">
              <span className="min-w-0 break-words">{label}</span>
              {detail && <span className="shrink-0 text-sm font-normal text-muted">{detail}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
