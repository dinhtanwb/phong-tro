import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { toDetailData } from "@/core/listings/get-listing-detail";
import type { ListingStatus } from "@/core/listings/types";
import { getContainer, getOwnListings } from "@/server/container";
import { listingStatusLabels } from "../../labels";
import { ListingView } from "../../phong/[id]/listing-view";
import { requirePage } from "../../require-page";

export const metadata: Metadata = { title: "Xem tin của tôi | Phòng trọ TP.HCM" };

const statusNotes: Record<ListingStatus, string> = {
  pending: "Tin đang chờ duyệt, người thuê chưa thấy.",
  published: "Người thuê đang thấy tin này.",
  rejected: "Tin không được duyệt, người thuê không thấy.",
  rented: "Phòng đã cho thuê, tin không còn hiện khi tìm phòng.",
  hidden: "Tin đang ẩn, người thuê không thấy.",
};

export default async function OwnListingPage({ params }: PageProps<"/tin-cua-toi/[id]">) {
  const { id } = await params;
  const user = await requirePage("/tin-cua-toi", `/tin-cua-toi/${encodeURIComponent(id)}`);
  const found = await getOwnListings().find(user.id, id);
  if (!found) notFound();
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <Link href="/tin-cua-toi" className="inline-flex min-h-12 items-center font-semibold text-brand underline">Về Tin của tôi</Link>
      <div role="status" className="mb-6 mt-2 rounded-lg border border-line bg-white p-4">
        <p className="font-semibold">{listingStatusLabels[found.status]}</p>
        <p className="text-muted">{statusNotes[found.status]}</p>
        {found.rejectionReason && (
          <>
            <p className="mt-3 text-sm font-medium">Lý do từ chối</p>
            <p className="whitespace-pre-line break-words">{found.rejectionReason}</p>
          </>
        )}
      </div>
      <ListingView listing={toDetailData(found.detail, getContainer().images)} isPreview />
    </main>
  );
}
