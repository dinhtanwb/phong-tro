import Link from "next/link";
import { changesFrom, type StatusChange } from "@/core/listings/change-status";
import { isEditable } from "@/core/listings/edit-listing";
import { isLocatable } from "@/core/listings/set-location";
import type { ListingStatus, OwnListing } from "@/core/listings/types";
import { formatDate, formatNumber, formatVnd, listingStatusLabels } from "../labels";
import { ActionButton } from "../action-button";
import { changeStatusAction, duplicateListingAction, removeListingAction } from "./actions";
import { MoreMenu } from "./more-menu";
import { Photo } from "../photo";

const changeLabels: Record<StatusChange, string> = { hide: "Ẩn tin", show: "Hiện lại", mark_rented: "Báo hết phòng", reopen: "Cho thuê lại" };
/** Việc hay làm nhất ở từng trạng thái, để ngoài. Việc khác nằm trong menu Thêm. */
const mainChanges: Partial<Record<ListingStatus, StatusChange>> = { published: "mark_rented", hidden: "show", rented: "reopen" };
const badgeStyles: Record<ListingStatus, string> = {
  pending: "border-ink text-ink", published: "border-brand bg-brand text-white", rejected: "border-red-700 text-red-700",
  rented: "border-line text-muted", hidden: "border-line text-muted", blocked: "border-red-700 text-red-700",
};
const linkStyle = "inline-flex min-h-12 items-center px-3 font-medium text-brand hover:underline";

export function OwnListingRow({ listing, imageUrl }: { listing: OwnListing; imageUrl: string | null }) {
  const { id, title, status, monthlyRent, street, ward, createdAt, viewCount, hasLocation } = listing;
  const isRefused = status === "rejected" || status === "blocked";
  const mainChange = mainChanges[status];
  const changeButton = (change: StatusChange) => (
    <ActionButton key={change} action={changeStatusAction.bind(null, id, change)} label={changeLabels[change]} name={title} pendingText="Đang đổi…" />
  );
  const copyButton = <ActionButton action={duplicateListingAction.bind(null, id)} label="Sao chép" name={title} pendingText="Đang sao chép…" />;
  return (
    <li className="min-w-0 rounded-lg border border-line bg-white">
      {/* Tin chưa hiển thị thì trang công khai không mở được, nên xem ở trang riêng của chủ trọ. */}
      <Link href={status === "published" ? `/phong/${id}` : `/tin-cua-toi/${id}`} className="flex gap-3 p-3 hover:text-brand">
        {imageUrl && <Photo src={imageUrl} alt="" sizes="80px" className="size-20 shrink-0 rounded-md object-cover" />}
        <span className="min-w-0 flex-1">
          <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${badgeStyles[status]}`}>{listingStatusLabels[status]}</span>
          <span className="mt-1 block break-words font-semibold">{title}</span>
          <span className="block text-sm font-medium">{formatVnd(monthlyRent)}/tháng</span>
          <span className="block break-words text-sm text-muted">{street}, {ward}</span>
          <span className="block text-sm text-muted">Gửi {formatDate(createdAt)}{(status === "published" || viewCount > 0) && `, ${formatNumber(viewCount)} lượt xem`}</span>
          {isRefused && <span className="mt-1 block text-sm font-medium text-red-700">Bấm để xem lý do</span>}
        </span>
      </Link>
      {isLocatable(status) && !hasLocation && (
        <p className="flex flex-wrap items-center border-t border-line pl-3 text-sm font-medium text-red-700">
          Chưa có trên bản đồ. <Link href={`/tin-cua-toi/${id}/vi-tri`} aria-label={`Ghim vị trí ${title}`} className={linkStyle}>Ghim vị trí</Link>
        </p>
      )}
      <div className="flex flex-wrap border-t border-line">
        {isEditable(status) && <Link href={`/tin-cua-toi/${id}/sua`} aria-label={`Sửa tin ${title}`} className={linkStyle}>Sửa tin</Link>}
        {mainChange && changeButton(mainChange)}
        {/* Tin bị ẩn do vi phạm không sửa được, muốn đăng lại thì phải sao chép. */}
        {status === "blocked" && copyButton}
        {/* Đổi trạng thái xong thì menu đóng lại. */}
        <MoreMenu key={status} name={title}>
          {isLocatable(status) && hasLocation && <div><Link href={`/tin-cua-toi/${id}/vi-tri`} aria-label={`Sửa vị trí ${title}`} className={linkStyle}>Sửa vị trí</Link></div>}
          {changesFrom(status).filter((change) => change !== mainChange).map(changeButton)}
          {status !== "blocked" && copyButton}
          <ActionButton
            action={removeListingAction.bind(null, id)} label="Xóa" name={title} pendingText="Đang xóa…" danger
            confirmText={`Xóa tin "${title}" cùng toàn bộ ảnh? Không khôi phục được.`}
          />
        </MoreMenu>
      </div>
    </li>
  );
}
