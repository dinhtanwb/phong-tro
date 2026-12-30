import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isBlockable } from "@/core/listings/block-listing";
import { toDetailData } from "@/core/listings/get-listing-detail";
import { getContainer, getReviews } from "@/server/container";
import { ActionButton } from "../../action-button";
import { formatDate, listingStatusLabels } from "../../labels";
import { LogList } from "../../log-list";
import { AdminPanel } from "../../phong/[id]/admin-panel";
import { ListingView } from "../../phong/[id]/listing-view";
import { BackLink } from "../../page-shell";
import { requirePage } from "../../require-page";
import { unblockListingAction } from "../actions";
import { BlockForm } from "../block-form";

export const metadata: Metadata = { title: "Xem tin | Phòng trọ TP.HCM" };

/** Admin xem được tin ở mọi trạng thái. Tin chờ duyệt thì xem ở trang duyệt. */
export default async function ManageListingPage({ params }: PageProps<"/quan-ly-tin/[id]">) {
  const { id } = await params;
  await requirePage("/quan-ly-tin", `/quan-ly-tin/${encodeURIComponent(id)}`);
  const reviews = getReviews();
  const [found, actions] = await Promise.all([reviews.find(id), reviews.listActions({ listingId: id, limit: 20 })]);
  if (!found) notFound();
  const { status, rejectionReason, blockedReason, ownerId, isOwnerLocked, detail } = found;
  if (status === "pending") redirect(`/duyet-tin/${id}`);
  const listing = toDetailData(detail, getContainer().images);
  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <BackLink href="/quan-ly-tin">Về Quản lý tin</BackLink>
      <div className="card mt-2 p-5">
        <p>Tin của <Link href={`/nguoi-dung?ma=${ownerId}`} className="font-semibold text-ink underline underline-offset-4 hover:text-brand">{detail.landlordName}</Link>, gửi ngày {formatDate(detail.createdAt)}. Trạng thái: <strong>{listingStatusLabels[status]}</strong>.</p>
        {isOwnerLocked && <p className="mt-1 font-medium text-red-700">Chủ trọ đang bị khóa, nên người thuê không thấy tin này.</p>}
        {rejectionReason && <p className="mt-1 whitespace-pre-line break-words"><span className="font-medium">Lý do từ chối:</span> {rejectionReason}</p>}
        {blockedReason && <p className="mt-1 whitespace-pre-line break-words"><span className="font-medium">Lý do ẩn tin:</span> {blockedReason}</p>}
        {status === "published" && !isOwnerLocked && <Link href={`/phong/${id}`} className="inline-flex min-h-12 items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Mở trang người thuê thấy</Link>}
        {isBlockable(status) && <BlockForm id={id} />}
        {status === "blocked" && (
          <div className="-mx-3">
            <ActionButton
              action={unblockListingAction.bind(null, id)} label="Khôi phục tin" name={detail.title} pendingText="Đang khôi phục…"
              confirmText="Khôi phục tin về trạng thái trước khi bị ẩn? Nếu trước đó tin đang hiển thị thì người thuê thấy lại ngay."
            />
          </div>
        )}
      </div>
      {/* Tin không hiển thị thì chỉ gỡ được nhãn, không gắn được. */}
      {(status === "published" || detail.isVerified) && <AdminPanel listing={listing} />}
      {actions.length > 0 && (
        <details className="card mt-4 px-5">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Các lần admin xử lý tin này ({actions.length === 20 ? "20 lần gần nhất" : actions.length})</summary>
          <LogList entries={actions} showListing={false} isPlain />
        </details>
      )}
      <div className="mt-6"><ListingView listing={listing} /></div>
    </main>
  );
}
