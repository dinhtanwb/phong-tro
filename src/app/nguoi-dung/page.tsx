import type { Metadata } from "next";
import { USER_ROLES } from "@/core/accounts/roles";
import { getMembers } from "@/server/container";
import { formatNumber, userRoleLabels } from "../labels";
import { AccountPage, PageHeader } from "../page-shell";
import { requirePage } from "../require-page";
import { SearchPill } from "../search-pill";
import { segment, segmentLabel, segmentSelect } from "../search-styles";
import { MemberRow } from "./member-row";

export const metadata: Metadata = { title: "Người dùng | Phòng trọ TP.HCM" };

const LIMIT = 50;

/** `ma` là id của một người, dùng cho liên kết từ trang khác. */
export default async function MembersPage({ searchParams }: PageProps<"/nguoi-dung">) {
  const user = await requirePage("/nguoi-dung");
  const { tim, vai_tro, ma, khoa } = await searchParams;
  const text = typeof tim === "string" ? tim.trim().slice(0, 200) : "";
  const role = USER_ROLES.find((value) => value === vai_tro);
  const id = typeof ma === "string" ? ma : undefined;
  const onlyLocked = khoa === "1";
  const { items, total } = await getMembers().search({ text, role, id, onlyLocked, limit: LIMIT });
  const isFiltered = text !== "" || role !== undefined || id !== undefined || onlyLocked;
  return (
    <AccountPage page="/nguoi-dung" role={user.role}>
      <PageHeader title="Người dùng" />
      <SearchPill
        action="/nguoi-dung" label="Tên, email hoặc số điện thoại" text={text} hint="Gõ không dấu cũng được. Không gồm chủ trọ minh họa."
        below={(
          <label className="flex min-h-12 cursor-pointer items-center gap-3">
            <input key={String(onlyLocked)} type="checkbox" name="khoa" value="1" defaultChecked={onlyLocked} className="size-5 accent-brand" />
            Chỉ hiện tài khoản bị khóa
          </label>
        )}
      >
        <label className={segment}>
          <span className={segmentLabel}>Vai trò</span>
          <select key={role} name="vai_tro" defaultValue={role ?? ""} className={segmentSelect}>
            <option value="">Tất cả</option>
            {USER_ROLES.map((value) => <option key={value} value={value}>{userRoleLabels[value]}</option>)}
          </select>
        </label>
      </SearchPill>
      <p role="status" className="mt-6 text-muted">
        {total === 0 ? "Không có người nào khớp." : `${isFiltered ? "Tìm thấy" : "Có"} ${formatNumber(total)} người, mới đăng ký ở trên.`}
        {total > items.length && ` Đang hiện ${items.length} người, bạn gõ thêm chữ để thu hẹp.`}
      </p>
      <ul className="mt-5 grid items-start gap-4 empty:hidden xl:grid-cols-2">{items.map((member) => <MemberRow key={member.id} member={member} />)}</ul>
    </AccountPage>
  );
}
