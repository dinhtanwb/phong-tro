import Link from "next/link";
import type { AdminAction, AdminLogEntry } from "@/core/listings/admin-log";
import { formatDateTime } from "./labels";

const actionLabels: Record<AdminAction, string> = {
  approve: "Duyệt tin", reject: "Từ chối tin", verify: "Gắn nhãn Đã xác minh", unverify: "Gỡ nhãn Đã xác minh",
  resolve_reports: "Đóng báo cáo: có vi phạm, đã xử lý", dismiss_reports: "Đóng báo cáo: không thấy vi phạm", block: "Ẩn tin vi phạm", unblock: "Khôi phục tin bị ẩn", lock: "Khóa tài khoản", unlock: "Mở khóa tài khoản",
  verify_phone: "Xác thực số điện thoại", unverify_phone: "Gỡ xác thực số điện thoại",
};

const NEEDS_REASON: readonly AdminAction[] = ["reject", "block", "lock"];

const nameLink = "inline-flex min-h-11 max-w-full items-center font-medium underline underline-offset-4 hover:text-brand";

/** `showListing` tắt khi mọi dòng đều thuộc một tin. `isPlain` khi đã nằm sẵn trong một thẻ. */
export function LogList({ entries, showListing = true, isPlain = false }: { entries: AdminLogEntry[]; showListing?: boolean; isPlain?: boolean }) {
  return (
    <ol className={isPlain ? "divide-y divide-line" : "card mt-5 divide-y divide-line px-5 empty:hidden"}>
      {entries.map(({ id, action, adminName, listingId, listingTitle, memberId, memberName, note, createdAt }) => (
        <li key={id} className="gap-6 py-4 sm:flex sm:justify-between">
          <div className="min-w-0">
            <p className="font-semibold">{actionLabels[action]}</p>
            {memberName !== null && (memberId
              ? <Link href={`/nguoi-dung?ma=${memberId}`} className={nameLink}><span className="min-w-0 break-words">{memberName}</span></Link>
              : <p className="break-words">{memberName} <span className="text-muted">(tài khoản đã xóa)</span></p>)}
            {showListing && listingTitle !== null && (listingId
              ? <Link href={`/quan-ly-tin/${listingId}`} className={nameLink}><span className="min-w-0 break-words">{listingTitle}</span></Link>
              : <p className="break-words">{listingTitle} <span className="text-muted">(tin đã xóa)</span></p>)}
            {note && <p className="whitespace-pre-line break-words"><span className="font-medium">{NEEDS_REASON.includes(action) ? "Lý do" : "Ghi chú"}:</span> {note}</p>}
          </div>
          <p className="break-words text-sm text-muted sm:max-w-56 sm:shrink-0 sm:text-right">{adminName ?? "Tài khoản đã xóa"}, <time dateTime={createdAt.toISOString()}>{formatDateTime(createdAt)}</time></p>
        </li>
      ))}
    </ol>
  );
}
