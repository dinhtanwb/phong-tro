import type { Metadata } from "next";
import Link from "next/link";
import { REPORT_STATUSES } from "@/core/listings/reports";
import { getReports } from "@/server/container";
import { formatDate, formatNumber, listingStatusLabels, reportReasonLabels, reportStatusLabels } from "../labels";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Xử lý báo cáo | Phòng trọ TP.HCM" };

const LIMIT = 200;

export default async function ReceivedReportsPage({ searchParams }: PageProps<"/xu-ly-bao-cao">) {
  await requirePage("/xu-ly-bao-cao");
  const { trang_thai } = await searchParams;
  const status = REPORT_STATUSES.find((value) => value === trang_thai) ?? "open";
  const { items, total } = await getReports().list({ status, limit: LIMIT });
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Xử lý báo cáo</h1>
      <nav aria-label="Lọc báo cáo theo trạng thái" className="mt-4 flex flex-wrap gap-2">
        {REPORT_STATUSES.map((value) => (
          <Link
            key={value} href={value === "open" ? "/xu-ly-bao-cao" : `/xu-ly-bao-cao?trang_thai=${value}`} aria-current={value === status ? "page" : undefined}
            className={`inline-flex min-h-12 items-center rounded-full border px-4 text-sm font-medium ${value === status ? "border-brand bg-brand text-white" : "border-line bg-white hover:text-brand"}`}
          >
            {reportStatusLabels[value]}
          </Link>
        ))}
      </nav>
      <p className="mt-4 text-muted">
        {total === 0 ? "Không có báo cáo nào." : `Có ${formatNumber(total)} báo cáo, ${status === "open" ? "cũ nhất" : "mới nhất"} ở trên.`}
        {total > items.length && ` Đang hiện ${items.length} báo cáo.`}
      </p>
      <ul className="mt-4 grid gap-3 empty:hidden">
        {items.map(({ id, listingId, listingTitle, listingStatus, landlordName, reporterName, reason, details, createdAt }) => (
          <li key={id} className="rounded-lg border border-line bg-white p-4">
            {listingId
              ? <Link href={`/quan-ly-tin/${listingId}`} className="inline-flex min-h-12 max-w-full items-center font-semibold text-brand underline"><span className="min-w-0 break-words">{listingTitle}</span></Link>
              : <p className="break-words font-semibold">{listingTitle} <span className="font-normal text-muted">(tin đã xóa)</span></p>}
            {listingStatus && <p className="break-words text-sm text-muted">Tin của {landlordName}, {listingStatusLabels[listingStatus].toLowerCase()}</p>}
            <p className="mt-2 font-medium">{reportReasonLabels[reason]}</p>
            {details && <p className="whitespace-pre-line break-words">{details}</p>}
            <p className="mt-1 break-words text-sm text-muted">{reporterName ?? "Tài khoản đã xóa"}, gửi ngày {formatDate(createdAt)}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
