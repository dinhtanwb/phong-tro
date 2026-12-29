import type { Metadata } from "next";
import Link from "next/link";
import { getReports } from "@/server/container";
import { formatDate, reportReasonLabels, reportStatusLabels } from "../labels";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Báo cáo đã gửi | Phòng trọ TP.HCM" };

const LIMIT = 100;

export default async function MyReportsPage() {
  const user = await requirePage("/bao-cao-da-gui");
  const reports = await getReports().listByReporter(user.id, LIMIT);
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Báo cáo đã gửi</h1>
      <p className="mt-2 text-muted">{reports.length === 0 ? "Bạn chưa báo cáo tin nào. Thấy tin sai sự thật, bạn bấm “Báo cáo tin này” ở cuối trang phòng." : "Báo cáo mới nhất ở trên. Chủ trọ không biết ai đã báo cáo."}</p>
      <ul className="mt-4 grid gap-3 empty:hidden">
        {reports.map(({ id, listingId, listingTitle, reason, details, status, createdAt, note }) => (
          <li key={id} className="rounded-lg border border-line bg-white p-4">
            {listingId
              ? <Link href={`/phong/${listingId}`} className="inline-flex min-h-12 max-w-full items-center font-semibold text-brand underline"><span className="min-w-0 break-words">{listingTitle}</span></Link>
              : <p className="break-words font-semibold">{listingTitle} <span className="font-normal text-muted">(không còn hiển thị)</span></p>}
            <p className="mt-1">Lý do: {reportReasonLabels[reason]}</p>
            {details && <p className="whitespace-pre-line break-words text-sm text-muted">{details}</p>}
            <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted">
              <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${status === "resolved" ? "border-brand text-brand" : "border-line text-ink"}`}>{reportStatusLabels[status]}</span>
              Gửi ngày {formatDate(createdAt)}
            </p>
            {note && <p className="mt-2 whitespace-pre-line break-words"><span className="font-medium">Người quản trị:</span> {note}</p>}
          </li>
        ))}
      </ul>
    </main>
  );
}
