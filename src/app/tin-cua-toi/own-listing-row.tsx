import Link from "next/link";
import { changesFrom, type StatusChange } from "@/core/listings/change-status";
import { isEditable } from "@/core/listings/edit-listing";
import { isLocatable } from "@/core/listings/set-location";
import type { ListingStatus, OwnListing } from "@/core/listings/types";
import { formatDate, formatNumber, formatVnd } from "../labels";
import { Icon } from "../icons";
import { StatusBadge } from "../status-badge";
import { ActionButton } from "../action-button";
import { changeStatusAction, duplicateListingAction, removeListingAction } from "./actions";
import { MoreMenu } from "./more-menu";
import { Photo } from "../photo";

const changeLabels: Record<StatusChange, string> = { hide: "Ẩn tin", show: "Hiện lại", mark_rented: "Báo hết phòng", reopen: "Cho thuê lại" };
/** Việc hay làm nhất ở từng trạng thái, để ngoài. Việc khác nằm trong menu Thêm. */
const mainChanges: Partial<Record<ListingStatus, StatusChange>> = { published: "mark_rented", hidden: "show", rented: "reopen" };
const linkStyle = "inline-flex min-h-12 items-center px-3 font-semibold underline-offset-4 hover:underline";

export function OwnListingRow({ listing, imageUrl }: { listing: OwnListing; imageUrl: string | null }) {
  const { id, title, status, monthlyRent, street, ward, createdAt, viewCount, hasLocation } = listing;
  const isRefused = status === "rejected" || status === "blocked";
  const mainChange = mainChanges[status];
  const changeButton = (change: StatusChange) => (
    <ActionButton key={change} action={changeStatusAction.bind(null, id, change)} label={changeLabels[change]} name={title} pendingText="Đang đổi…" />
  );
  const copyButton = <ActionButton action={duplicateListingAction.bind(null, id)} label="Sao chép" name={title} pendingText="Đang sao chép…" />;
  return (
    <li className="card flex min-w-0 flex-col">
      {/* Tin chưa hiển thị thì trang công khai không mở được, nên xem ở trang riêng của chủ trọ. */}
      <Link href={status === "published" ? `/phong/${id}` : `/tin-cua-toi/${id}`} className="flex flex-1 gap-4 rounded-t-2xl p-4 sm:relative sm:flex-col sm:gap-0 sm:p-0">
        {imageUrl
          ? <Photo src={imageUrl} alt="" sizes="(min-width: 640px) 384px, 96px" className="size-24 shrink-0 rounded-xl bg-line object-cover sm:aspect-[4/3] sm:h-auto sm:w-full sm:rounded-t-2xl sm:rounded-b-none" />
          : <span className="grid size-24 shrink-0 place-items-center rounded-xl bg-paper text-muted sm:aspect-[4/3] sm:h-auto sm:w-full sm:rounded-t-2xl sm:rounded-b-none"><Icon name="home" className="size-8" /></span>}
        <span className="min-w-0 flex-1 sm:p-4">
          <StatusBadge status={status} className="sm:absolute sm:top-3 sm:left-3" />
          <span className="mt-1 block break-words font-semibold sm:mt-0">{title}</span>
          <span className="block"><strong>{formatVnd(monthlyRent)}</strong>/tháng</span>
          <span className="block break-words text-sm text-muted">{street}, {ward}</span>
          <span className="block text-sm text-muted">Gửi {formatDate(createdAt)}{(status === "published" || viewCount > 0) && `, ${formatNumber(viewCount)} lượt xem`}</span>
          {isRefused && <span className="mt-1 block text-sm font-medium text-red-700">Bấm để xem lý do</span>}
        </span>
      </Link>
      {isLocatable(status) && !hasLocation && (
        <p className="flex flex-wrap items-center border-t border-line pl-4 text-sm font-medium text-red-700">
          Chưa có trên bản đồ. <Link href={`/tin-cua-toi/${id}/vi-tri`} aria-label={`Ghim vị trí ${title}`} className={linkStyle}>Ghim vị trí</Link>
        </p>
      )}
      <div className="flex flex-wrap border-t border-line px-1 text-sm">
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
