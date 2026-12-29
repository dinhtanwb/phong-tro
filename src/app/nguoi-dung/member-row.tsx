import { MAX_LOCK_REASON_LENGTH } from "@/core/accounts/lock-account";
import type { Member } from "@/core/accounts/members";
import { phoneCode } from "@/server/phone-code";
import { ActionButton } from "../action-button";
import { formatDate, formatNumber, userRoleLabels } from "../labels";
import { ReasonForm } from "../reason-form";
import { lockAccountAction, unlockAccountAction, unverifyPhoneAction, verifyPhoneAction } from "./actions";

export function MemberRow({ member: { id, fullName, email, emailVerified, phone, phoneVerified, role, createdAt, listingCount, lockedAt, lockReason } }: { member: Member }) {
  return (
    <li className="rounded-lg border border-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-x-2">
        <p className="min-w-0 break-words font-semibold">{fullName}</p>
        <span className="rounded-full border border-line px-2 py-0.5 text-xs font-medium">{userRoleLabels[role]}</span>
      </div>
      {email && <p className="break-words">{email}{!emailVerified && <span className="text-muted"> (chưa xác nhận)</span>}</p>}
      {phone && <p>{phone}{phoneVerified && <span className="text-muted"> (đã xác thực)</span>}</p>}
      {phone && role !== "renter" && !lockedAt && (
        <div className="-mx-3">
          {!phoneVerified && <p className="px-3 text-sm text-muted">Mã xác thực số: <strong className="text-ink">{phoneCode(id, phone)}</strong>. Chỉ bấm khi nhận được đúng mã này từ đúng số {phone}.</p>}
          {phoneVerified
            ? <ActionButton action={unverifyPhoneAction.bind(null, id)} label="Gỡ xác thực số" name={fullName} pendingText="Đang gỡ…" confirmText={`Gỡ xác thực số ${phone} của "${fullName}"?`} />
            : <ActionButton action={verifyPhoneAction.bind(null, id, phone)} label="Xác thực số" name={fullName} pendingText="Đang lưu…" />}
        </div>
      )}
      <p className="text-sm text-muted">Đăng ký ngày {formatDate(createdAt)}{listingCount > 0 && `, ${formatNumber(listingCount)} tin`}</p>
      {lockedAt && (
        <div className="mt-2 border-t border-line pt-2">
          <p className="font-medium text-red-700">Bị khóa từ ngày {formatDate(lockedAt)}</p>
          {lockReason && <p className="whitespace-pre-line break-words"><span className="font-medium">Lý do:</span> {lockReason}</p>}
          <div className="-mx-3">
            <ActionButton
              action={unlockAccountAction.bind(null, id)} label="Mở khóa" name={fullName} pendingText="Đang mở khóa…"
              confirmText={`Mở khóa tài khoản "${fullName}"? Người này đăng nhập lại được, và tin đang hiển thị của họ hiện lại ngay.`}
            />
          </div>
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
