import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { getListingDetail, type ListingDetailData } from "@/core/listings/get-listing-detail";
import { getLandlordListings } from "@/core/listings/get-landlord-listings";
import { getSimilarListings } from "@/core/listings/get-similar-listings";
import { wardPath } from "@/core/listings/ward-slug";
import { getContainer } from "@/server/container";
import { siteBase } from "@/server/links";
import { reportError } from "@/server/report-error";
import { AdminPanel } from "./admin-panel";
import { listingMetadata } from "./listing-metadata";
import { ListingView } from "./listing-view";
import { RecordView } from "./record-view";
import { ReportForm } from "./report-form";
import { structuredData, toScriptJson } from "./structured-data";
import { CARD_ROW } from "../../card-row";
import { BackToList } from "../../last-list";
import { ListingCard } from "../../listing-card";

// generateMetadata và trang cùng cần dữ liệu này, cache để chỉ đọc một lần mỗi lượt xem.
const loadListing = cache((id: string) => getListingDetail(getContainer(), id));

export async function generateMetadata({ params }: PageProps<"/phong/[id]">): Promise<Metadata> {
  const listing = await loadListing((await params).id);
  return listing ? listingMetadata(listing) : { title: "Không tìm thấy phòng" };
}

export default async function ListingPage({ params }: PageProps<"/phong/[id]">) {
  const listing = await loadListing((await params).id);
  if (!listing) notFound();

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 pb-32 sm:py-10 lg:pb-10">
      <StructuredData listing={listing} />
      <RecordView id={listing.id} />
      <BackToList />

      <Suspense>
        <AdminPanel listing={listing} />
      </Suspense>

      <ListingView listing={listing} />
      {/* Phòng minh họa không có thật nên không có gì để báo cáo. */}
      {listing.contact.status !== "sample" && <ReportForm id={listing.id} />}

      <p className="mt-8">
        <Link href={wardPath(getContainer().wards, listing.ward)} className="inline-flex min-h-12 items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Xem mọi phòng ở {listing.ward}</Link>
      </p>

      {/* Tải sau để không làm chậm thông tin chính. */}
      <Suspense>
        <LandlordListings listing={listing} />
      </Suspense>
      <Suspense>
        <SimilarListings listing={listing} />
      </Suspense>
    </main>
  );
}

function StructuredData({ listing }: { listing: ListingDetailData }) {
  const base = siteBase();
  // schema.org cần địa chỉ đầy đủ, nên thiếu APP_URL thì bỏ qua.
  const data = base && structuredData(listing, (path) => new URL(path, base).href);
  return data ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScriptJson(data) }} /> : null;
}

type Cards = Awaited<ReturnType<typeof getSimilarListings>>;

// Phần phụ của trang: tải lỗi thì ẩn đi, không làm hỏng thông tin chính.
const orNothing = (name: string, cards: Promise<Cards>) =>
  cards.catch((error: unknown): Cards => {
    reportError(`Tải ${name}`, error);
    return [];
  });

async function LandlordListings({ listing }: { listing: ListingDetailData }) {
  const items = await orNothing("tin khác của chủ trọ", getLandlordListings(getContainer(), listing.id));
  return <CardSection title={`Tin khác của ${listing.contact.landlordName}`} items={items} />;
}

async function SimilarListings({ listing }: { listing: ListingDetailData }) {
  return <CardSection title="Phòng tương tự" items={await orNothing("phòng tương tự", getSimilarListings(getContainer(), listing))} />;
}

function CardSection({ title, items }: { title: string; items: Cards }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-12 border-t border-line pt-8">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <ul className={CARD_ROW}>
        {items.map((item) => <ListingCard key={item.id} listing={item} />)}
      </ul>
    </section>
  );
}
