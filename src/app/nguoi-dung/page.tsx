import type { Metadata } from "next";
import Form from "next/form";
import { USER_ROLES } from "@/core/accounts/roles";
import { getMembers } from "@/server/container";
import { formatNumber, userRoleLabels } from "../labels";
import { requirePage } from "../require-page";
import { MemberRow } from "./member-row";

export const metadata: Metadata = { title: "Người dùng | Phòng trọ TP.HCM" };

const LIMIT = 50;

/** `ma` là id của một người, dùng cho liên kết từ trang khác. */
export default async function MembersPage({ searchParams }: PageProps<"/nguoi-dung">) {
  await requirePage("/nguoi-dung");
  const { tim, vai_tro, ma, khoa } = await searchParams;
  const text = typeof tim === "string" ? tim.trim().slice(0, 200) : "";
  const role = USER_ROLES.find((value) => value === vai_tro);
  const id = typeof ma === "string" ? ma : undefined;
  const onlyLocked = khoa === "1";
  const { items, total } = await getMembers().search({ text, role, id, onlyLocked, limit: LIMIT });
  const isFiltered = text !== "" || role !== undefined || id !== undefined || onlyLocked;
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Người dùng</h1>
      <Form action="/nguoi-dung" role="search" className="mt-4">
        <label htmlFor="tim" className="text-sm font-medium">Tên, email hoặc số điện thoại</label>
        <div className="mt-1 flex gap-2">
          <input key={text} id="tim" name="tim" type="search" defaultValue={text} maxLength={200} aria-describedby="tim-ghi-chu" className="h-12 min-w-0 flex-1 rounded-lg border border-line bg-white px-3 text-base text-ink" />
          <button className="h-12 shrink-0 rounded-lg bg-brand px-5 font-semibold text-white">Tìm</button>
        </div>
        <label htmlFor="vai-tro" className="mt-3 block text-sm font-medium">Vai trò</label>
        <select key={role} id="vai-tro" name="vai_tro" defaultValue={role ?? ""} className="mt-1 h-12 w-full rounded-lg border border-line bg-white px-3 text-base text-ink">
          <option value="">Tất cả</option>
          {USER_ROLES.map((value) => <option key={value} value={value}>{userRoleLabels[value]}</option>)}
        </select>
        <label className="mt-1 flex min-h-12 cursor-pointer items-center gap-3">
          <input key={String(onlyLocked)} type="checkbox" name="khoa" value="1" defaultChecked={onlyLocked} className="size-5 accent-brand" />
          Chỉ hiện tài khoản bị khóa
        </label>
        <p id="tim-ghi-chu" className="mt-1 text-sm text-muted">Gõ không dấu cũng được. Không gồm chủ trọ minh họa.</p>
      </Form>
      <p role="status" className="mt-6 text-muted">
        {total === 0 ? "Không có người nào khớp." : `${isFiltered ? "Tìm thấy" : "Có"} ${formatNumber(total)} người, mới đăng ký ở trên.`}
        {total > items.length && ` Đang hiện ${items.length} người, bạn gõ thêm chữ để thu hẹp.`}
      </p>
      <ul className="mt-3 grid gap-3 empty:hidden">{items.map((member) => <MemberRow key={member.id} member={member} />)}</ul>
    </main>
  );
}
