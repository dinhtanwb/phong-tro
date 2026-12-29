import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isEditable } from "@/core/listings/edit-listing";
import { toDetailData } from "@/core/listings/get-listing-detail";
import type { ListingStatus } from "@/core/listings/types";
import { getContainer, getOwnListings } from "@/server/container";
import { listingStatusLabels } from "../../labels";
import { ListingView } from "../../phong/[id]/listing-view";
import { PostingRulesLink } from "../../posting-rules-link";
import { requirePage } from "../../require-page";
import { RejectionReason } from "../rejection-reason";

export const metadata: Metadata = { title: "Xem tin của tôi | Phòng trọ TP.HCM" };

const statusNotes: Record<ListingStatus, string> = {
  pending: "Tin đang chờ duyệt, người thuê chưa thấy.",
  published: "Người thuê đang thấy tin này.",
  rejected: "Tin không được duyệt, người thuê không thấy.",
  rented: "Phòng đã cho thuê, tin không còn hiện khi tìm phòng.",
  hidden: "Tin đang ẩn, người thuê không thấy.",
  blocked: "Người quản trị đã ẩn tin vì vi phạm, bạn không tự hiện lại hay sửa được. Muốn đăng lại, bạn sao chép tin ở trang Tin của tôi, sửa cho đúng rồi gửi duyệt.",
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
        <RejectionReason reason={found.rejectionReason} />
        <RejectionReason reason={found.blockedReason} title="Lý do ẩn tin" />
        {(found.rejectionReason || found.blockedReason) && <PostingRulesLink />}
        {isEditable(found.status) && (
          <Link href={`/tin-cua-toi/${id}/sua`} className="mt-3 inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Sửa tin</Link>
        )}
      </div>
      <ListingView listing={toDetailData(found.detail, getContainer().images)} isPreview />
    </main>
  );
}
