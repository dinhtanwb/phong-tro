import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, primaryButton } from "../empty-state";
import { getReports } from "@/server/container";
import { formatDate, reportReasonLabels, reportStatusLabels } from "../labels";
import { AccountPage, PageHeader } from "../page-shell";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Báo cáo đã gửi | Phòng trọ TP.HCM" };

const LIMIT = 100;

export default async function MyReportsPage() {
  const user = await requirePage("/bao-cao-da-gui");
  const reports = await getReports().listByReporter(user.id, LIMIT);
  return (
    <AccountPage page="/bao-cao-da-gui" role={user.role}>
      <PageHeader title="Báo cáo đã gửi">{reports.length > 0 && "Báo cáo mới nhất ở trên. Chủ trọ không biết ai đã báo cáo."}</PageHeader>
      {reports.length === 0 && (
        <EmptyState icon="shield" title="Bạn chưa báo cáo tin nào">
          <p className="text-muted">Thấy tin sai sự thật, bạn bấm “Báo cáo tin này” ở cuối trang phòng.</p>
          <Link href="/" className={primaryButton}>Tìm phòng</Link>
        </EmptyState>
      )}
      <ul className="mt-6 grid gap-4 empty:hidden xl:grid-cols-2">
        {reports.map(({ id, listingId, listingTitle, reason, details, status, createdAt, note }) => (
          <li key={id} className="card min-w-0 p-5">
            {listingId
              ? <Link href={`/phong/${listingId}`} className="inline-flex min-h-12 max-w-full items-center font-semibold text-ink underline underline-offset-4 hover:text-brand"><span className="min-w-0 break-words">{listingTitle}</span></Link>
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
    </AccountPage>
  );
}
