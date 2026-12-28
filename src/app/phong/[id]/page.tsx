import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { getListingDetail, type ListingDetailData } from "@/core/listings/get-listing-detail";
import { getSimilarListings } from "@/core/listings/get-similar-listings";
import { getContainer } from "@/server/container";
import { ListingView } from "./listing-view";
import { RecordView } from "./record-view";
import { BackToList } from "../../last-list";
import { ListingCard } from "../../listing-card";

// generateMetadata và trang cùng cần dữ liệu này, cache để chỉ đọc một lần mỗi lượt xem.
const loadListing = cache((id: string) => getListingDetail(getContainer(), id));

export async function generateMetadata({ params }: PageProps<"/phong/[id]">): Promise<Metadata> {
  const listing = await loadListing((await params).id);
  return { title: listing ? `${listing.title} | Phòng trọ TP.HCM (bản demo)` : "Không tìm thấy phòng" };
}

export default async function ListingPage({ params }: PageProps<"/phong/[id]">) {
  const listing = await loadListing((await params).id);
  if (!listing) notFound();

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <RecordView id={listing.id} />
      <BackToList />

      <ListingView listing={listing} />

      {/* Tải sau để không làm chậm thông tin chính. */}
      <Suspense>
        <SimilarListings listing={listing} />
      </Suspense>
    </main>
  );
}

async function SimilarListings({ listing }: { listing: ListingDetailData }) {
  // Phần phụ của trang: tải lỗi thì ẩn đi, không làm hỏng thông tin chính.
  const items = await getSimilarListings(getContainer(), listing).catch((error: unknown) => {
    console.error("Không tải được phòng tương tự:", error);
    return [];
  });
  if (items.length === 0) return null;
  return (
    <section className="mt-12 border-t border-line pt-8">
      <h2 className="text-xl font-semibold">Phòng tương tự</h2>
      <ul className="mt-4 grid gap-x-5 gap-y-8 sm:grid-cols-3">
        {items.map((item) => <ListingCard key={item.id} listing={item} />)}
      </ul>
    </section>
  );
}
