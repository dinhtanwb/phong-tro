import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { checkRent } from "@/core/listings/check-rent";
import { toDetailData } from "@/core/listings/get-listing-detail";
import { getContainer, getReviews } from "@/server/container";
import { reportError } from "@/server/report-error";
import { formatDate } from "../../labels";
import { ListingView } from "../../phong/[id]/listing-view";
import { requirePage } from "../../require-page";
import { ApproveForm } from "./approve-form";
import { ChangesPanel } from "./changes-panel";
import { RejectForm } from "./reject-form";
import { RentNote } from "./rent-note";

export const metadata: Metadata = { title: "Xem tin chờ duyệt | Phòng trọ TP.HCM" };

export default async function ReviewListingPage({ params }: PageProps<"/duyet-tin/[id]">) {
  const { id } = await params;
  await requirePage("/duyet-tin", `/duyet-tin/${encodeURIComponent(id)}`);
  const reviews = getReviews();
  const { images } = getContainer();
  const [listing, previous] = await Promise.all([reviews.findPending(id), reviews.findPrevious(id)]);
  if (!listing) notFound();
  // Lỗi khi so giá thì không được chặn việc duyệt.
  const rent = await checkRent(reviews, listing).catch((error: unknown) => {
    reportError("So giá thuê", error);
    return null;
  });
  const seen = listing.updatedAt.getTime();
  return (
    <main className="mx-auto max-w-4xl px-4 pt-6 sm:pt-10">
      <Link href="/duyet-tin" className="inline-flex min-h-12 items-center font-semibold text-brand underline">Về danh sách chờ duyệt</Link>
      <p className="mb-6 mt-2 rounded-lg border border-line bg-white p-4">
        Chủ trọ <strong>{listing.landlordName}</strong> gửi ngày {formatDate(listing.createdAt)}. Người thuê sẽ thấy tin như dưới đây.
      </p>
      <RentNote check={rent} rent={listing.monthlyRent} ward={listing.ward} />
      {previous && <ChangesPanel previous={previous} current={listing} images={images} />}
      <ListingView listing={toDetailData(listing, images)} isPreview />
      <div className="sticky bottom-0 z-10 -mx-4 mt-8 border-t border-line bg-paper px-4 py-3">
        <RejectForm id={id} seen={seen} />
        <ApproveForm id={id} seen={seen} />
      </div>
    </main>
  );
}
