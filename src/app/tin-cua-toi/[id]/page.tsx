import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isEditable } from "@/core/listings/edit-listing";
import { toDetailData } from "@/core/listings/get-listing-detail";
import type { ListingStatus } from "@/core/listings/types";
import { getContainer, getOwnListings } from "@/server/container";
import { primaryButton } from "../../empty-state";
import { listingStatusLabels } from "../../labels";
import { ListingView } from "../../phong/[id]/listing-view";
import { PostingRulesLink } from "../../posting-rules-link";
import { BackLink } from "../../page-shell";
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
    <main className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <BackLink href="/tin-cua-toi">Về Tin của tôi</BackLink>
      <div role="status" className="card mt-2 mb-6 p-5">
        <p className="font-semibold">{listingStatusLabels[found.status]}</p>
        <p className="text-muted">{statusNotes[found.status]}</p>
        <RejectionReason reason={found.rejectionReason} />
        <RejectionReason reason={found.blockedReason} title="Lý do ẩn tin" />
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 empty:hidden">
          {isEditable(found.status) && <Link href={`/tin-cua-toi/${id}/sua`} className={primaryButton}>Sửa tin</Link>}
          {(found.rejectionReason || found.blockedReason) && <PostingRulesLink />}
        </div>
      </div>
      <ListingView listing={toDetailData(found.detail, getContainer().images)} isPreview />
    </main>
  );
}
