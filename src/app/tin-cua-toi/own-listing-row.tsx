import Link from "next/link";
import { changesFrom, type StatusChange } from "@/core/listings/change-status";
import { isEditable } from "@/core/listings/edit-listing";
import { isLocatable } from "@/core/listings/set-location";
import type { OwnListing } from "@/core/listings/types";
import { formatDate, formatNumber, formatVnd, listingStatusLabels } from "../labels";
import { ActionButton } from "../action-button";
import { changeStatusAction, duplicateListingAction, removeListingAction } from "./actions";

const changeLabels: Record<StatusChange, string> = { hide: "Ẩn tin", show: "Hiện lại", mark_rented: "Đánh dấu đã cho thuê", reopen: "Cho thuê lại" };

export function OwnListingRow({ listing, imageUrl }: { listing: OwnListing; imageUrl: string | null }) {
  const { id, title, status, monthlyRent, street, ward, createdAt, viewCount, hasLocation } = listing;
  return (
    <li className="rounded-lg border border-line bg-white">
      {/* Tin chưa hiển thị thì trang công khai không mở được, nên xem ở trang riêng của chủ trọ. */}
      <Link href={status === "published" ? `/phong/${id}` : `/tin-cua-toi/${id}`} className="flex gap-3 p-3 hover:text-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {imageUrl && <img src={imageUrl} alt="" className="size-20 shrink-0 rounded-md object-cover" />}
        <span className="min-w-0 flex-1">
          <span className="block break-words font-semibold">{title}</span>
          <span className="block text-sm">{formatVnd(monthlyRent)}/tháng</span>
          <span className="block break-words text-sm text-muted">{street}, {ward}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">
            <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${status === "published" ? "border-brand text-brand" : "border-line text-ink"}`}>{listingStatusLabels[status]}</span>
            Gửi ngày {formatDate(createdAt)}
          </span>
          {(status === "published" || viewCount > 0) && <span className="block text-sm text-muted">{formatNumber(viewCount)} lượt xem</span>}
          {isLocatable(status) && !hasLocation && <span className="mt-1 block text-sm font-medium text-red-700">Chưa có vị trí trên bản đồ</span>}
          {(status === "rejected" || status === "blocked") && <span className="mt-1 block text-sm font-medium text-red-700">Bấm để xem lý do</span>}
        </span>
      </Link>
      <div className="flex flex-wrap border-t border-line">
        {isEditable(status) && (
          <Link href={`/tin-cua-toi/${id}/sua`} aria-label={`Sửa tin ${title}`} className="inline-flex min-h-12 items-center px-3 font-medium text-brand hover:underline">Sửa tin</Link>
        )}
        {isLocatable(status) && (
          <Link href={`/tin-cua-toi/${id}/vi-tri`} aria-label={`${hasLocation ? "Sửa vị trí" : "Ghim vị trí"} ${title}`} className="inline-flex min-h-12 items-center px-3 font-medium text-brand hover:underline">
            {hasLocation ? "Sửa vị trí" : "Ghim vị trí"}
          </Link>
        )}
        {changesFrom(status).map((change) => (
          <ActionButton key={change} action={changeStatusAction.bind(null, id, change)} label={changeLabels[change]} name={title} pendingText="Đang đổi…" />
        ))}
        <ActionButton action={duplicateListingAction.bind(null, id)} label="Sao chép" name={title} pendingText="Đang sao chép…" />
        <ActionButton
          action={removeListingAction.bind(null, id)} label="Xóa" name={title} pendingText="Đang xóa…" danger
          confirmText={`Xóa tin "${title}" cùng toàn bộ ảnh? Không khôi phục được.`}
        />
      </div>
    </li>
  );
}
