import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { toDetailData } from "@/core/listings/get-listing-detail";
import { getContainer, getReviews } from "@/server/container";
import { formatDate, listingStatusLabels } from "../../labels";
import { AdminPanel } from "../../phong/[id]/admin-panel";
import { ListingView } from "../../phong/[id]/listing-view";
import { requirePage } from "../../require-page";

export const metadata: Metadata = { title: "Xem tin | Phòng trọ TP.HCM" };

/** Admin xem được tin ở mọi trạng thái. Tin chờ duyệt thì xem ở trang duyệt. */
export default async function ManageListingPage({ params }: PageProps<"/quan-ly-tin/[id]">) {
  const { id } = await params;
  await requirePage("/quan-ly-tin", `/quan-ly-tin/${encodeURIComponent(id)}`);
  const found = await getReviews().find(id);
  if (!found) notFound();
  const { status, rejectionReason, detail } = found;
  if (status === "pending") redirect(`/duyet-tin/${id}`);
  const listing = toDetailData(detail, getContainer().images);
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <Link href="/quan-ly-tin" className="inline-flex min-h-12 items-center font-semibold text-brand underline">Về Quản lý tin</Link>
      <div className="mt-2 rounded-lg border border-line bg-white p-4">
        <p>Tin của <strong>{detail.landlordName}</strong>, gửi ngày {formatDate(detail.createdAt)}. Trạng thái: <strong>{listingStatusLabels[status]}</strong>.</p>
        {rejectionReason && <p className="mt-1 whitespace-pre-line break-words"><span className="font-medium">Lý do từ chối:</span> {rejectionReason}</p>}
        {status === "published" && <Link href={`/phong/${id}`} className="inline-flex min-h-12 items-center font-semibold text-brand underline">Mở trang người thuê thấy</Link>}
      </div>
      {/* Tin không hiển thị thì chỉ gỡ được nhãn, không gắn được. */}
      {(status === "published" || detail.isVerified) && <AdminPanel listing={listing} />}
      <div className="mt-6"><ListingView listing={listing} /></div>
    </main>
  );
}
