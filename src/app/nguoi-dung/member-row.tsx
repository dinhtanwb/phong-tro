import type { Member } from "@/core/accounts/members";
import { formatDate, formatNumber, userRoleLabels } from "../labels";

export function MemberRow({ member: { fullName, email, emailVerified, phone, role, createdAt, listingCount } }: { member: Member }) {
  return (
    <li className="rounded-lg border border-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-x-2">
        <p className="min-w-0 break-words font-semibold">{fullName}</p>
        <span className="rounded-full border border-line px-2 py-0.5 text-xs font-medium">{userRoleLabels[role]}</span>
      </div>
      {email && <p className="break-words">{email}{!emailVerified && <span className="text-muted"> (chưa xác nhận)</span>}</p>}
      {phone && <p>{phone}</p>}
      <p className="text-sm text-muted">Đăng ký ngày {formatDate(createdAt)}{listingCount > 0 && `, ${formatNumber(listingCount)} tin`}</p>
    </li>
  );
}
