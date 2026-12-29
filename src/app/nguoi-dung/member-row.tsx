import { MAX_LOCK_REASON_LENGTH } from "@/core/accounts/lock-account";
import type { Member } from "@/core/accounts/members";
import { formatDate, formatNumber, userRoleLabels } from "../labels";
import { ReasonForm } from "../reason-form";
import { lockAccountAction } from "./actions";

export function MemberRow({ member: { id, fullName, email, emailVerified, phone, role, createdAt, listingCount, lockedAt, lockReason } }: { member: Member }) {
  return (
    <li className="rounded-lg border border-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-x-2">
        <p className="min-w-0 break-words font-semibold">{fullName}</p>
        <span className="rounded-full border border-line px-2 py-0.5 text-xs font-medium">{userRoleLabels[role]}</span>
      </div>
      {email && <p className="break-words">{email}{!emailVerified && <span className="text-muted"> (chưa xác nhận)</span>}</p>}
      {phone && <p>{phone}</p>}
      <p className="text-sm text-muted">Đăng ký ngày {formatDate(createdAt)}{listingCount > 0 && `, ${formatNumber(listingCount)} tin`}</p>
      {lockedAt && (
        <div className="mt-2 border-t border-line pt-2">
          <p className="font-medium text-red-700">Bị khóa từ ngày {formatDate(lockedAt)}</p>
          {lockReason && <p className="whitespace-pre-line break-words"><span className="font-medium">Lý do:</span> {lockReason}</p>}
        </div>
      )}
      {!lockedAt && role !== "admin" && (
        <ReasonForm
          action={lockAccountAction.bind(null, id)} title="Khóa tài khoản" maxLength={MAX_LOCK_REASON_LENGTH} submitText="Xác nhận khóa" pendingText="Đang khóa…"
          hint="Người này bị đăng xuất, thấy lý do khi đăng nhập lại. Tin của họ không hiện với người thuê cho tới khi mở khóa."
        />
      )}
    </li>
  );
}
