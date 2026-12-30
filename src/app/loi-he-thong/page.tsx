import type { Metadata } from "next";
import { getErrorLog } from "@/server/container";
import { ActionButton } from "../action-button";
import { formatDateTime, formatNumber } from "../labels";
import { AccountPage, PageHeader } from "../page-shell";
import { requirePage } from "../require-page";
import { resolveErrorAction } from "./actions";

export const metadata: Metadata = { title: "Lỗi hệ thống | Phòng trọ TP.HCM" };

const LIMIT = 50;

export default async function ErrorsPage() {
  const user = await requirePage("/loi-he-thong");
  const { items, total } = await getErrorLog().list(LIMIT);
  return (
    <AccountPage page="/loi-he-thong" role={user.role}>
      <PageHeader title="Lỗi hệ thống">
        {total === 0 ? "Không có lỗi nào trong 30 ngày qua." : `Có ${formatNumber(total)} loại lỗi, mới gặp ở trên. Lỗi không gặp lại trong 30 ngày thì tự xóa.`}
        {total > items.length && ` Đang hiện ${items.length} loại.`}
      </PageHeader>
      <ul className="mt-6 grid gap-4 empty:hidden">
        {items.map(({ key, source, task, message, total: times, firstAt, lastAt }) => (
          <li key={key} className="card p-5">
            <h2 className="break-words font-semibold">{task}</h2>
            <p className="mt-1 break-words font-mono text-sm">{message}</p>
            <p className="mt-2 text-sm text-muted">
              {source === "browser" ? "Trên trình duyệt" : "Trên máy chủ"}, {formatNumber(times)} lần. Gần nhất {formatDateTime(lastAt)}, lần đầu {formatDateTime(firstAt)}.
            </p>
            <div className="-mx-3 -mb-2"><ActionButton action={resolveErrorAction.bind(null, key)} label="Đã xử lý" name={task} pendingText="Đang xóa…" /></div>
          </li>
        ))}
      </ul>
    </AccountPage>
  );
}
