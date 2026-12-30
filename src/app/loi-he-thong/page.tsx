import type { Metadata } from "next";
import { getErrorLog } from "@/server/container";
import { ActionButton } from "../action-button";
import { formatDateTime, formatNumber } from "../labels";
import { requirePage } from "../require-page";
import { resolveErrorAction } from "./actions";

export const metadata: Metadata = { title: "Lỗi hệ thống | Phòng trọ TP.HCM" };

const LIMIT = 50;

export default async function ErrorsPage() {
  await requirePage("/loi-he-thong");
  const { items, total } = await getErrorLog().list(LIMIT);
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Lỗi hệ thống</h1>
      <p className="mt-2 text-muted">
        {total === 0 ? "Không có lỗi nào trong 30 ngày qua." : `Có ${formatNumber(total)} loại lỗi, mới gặp ở trên. Lỗi không gặp lại trong 30 ngày thì tự xóa.`}
        {total > items.length && ` Đang hiện ${items.length} loại.`}
      </p>
      <ul className="mt-4 grid gap-3 empty:hidden">
        {items.map(({ key, source, task, message, total: times, firstAt, lastAt }) => (
          <li key={key} className="rounded-lg border border-line bg-white p-4">
            <h2 className="break-words font-semibold">{task}</h2>
            <p className="mt-1 break-words font-mono text-sm">{message}</p>
            <p className="mt-2 text-sm text-muted">
              {source === "browser" ? "Trên trình duyệt" : "Trên máy chủ"}, {formatNumber(times)} lần. Gần nhất {formatDateTime(lastAt)}, lần đầu {formatDateTime(firstAt)}.
            </p>
            <div className="-mx-3 -mb-2"><ActionButton action={resolveErrorAction.bind(null, key)} label="Đã xử lý" name={task} pendingText="Đang xóa…" /></div>
          </li>
        ))}
      </ul>
    </main>
  );
}
