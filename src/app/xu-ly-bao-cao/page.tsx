import type { Metadata } from "next";
import Link from "next/link";
import { groupReports } from "@/core/listings/group-reports";
import { REPORT_STATUSES } from "@/core/listings/reports";
import { getReports } from "@/server/container";
import { formatNumber, reportStatusLabels } from "../labels";
import { requirePage } from "../require-page";
import { ReportBody, ReportedListing, ReportGroupCard } from "./report-group";

export const metadata: Metadata = { title: "Xử lý báo cáo | Phòng trọ TP.HCM" };

const LIMIT = 500;

export default async function ReceivedReportsPage({ searchParams }: PageProps<"/xu-ly-bao-cao">) {
  await requirePage("/xu-ly-bao-cao");
  const { trang_thai, da_dong } = await searchParams;
  const status = REPORT_STATUSES.find((value) => value === trang_thai) ?? "open";
  const { items, total } = await getReports().list({ status, limit: LIMIT });
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Xử lý báo cáo</h1>
      {da_dong === "1" && <p role="status" className="mt-4 rounded-lg border border-brand bg-white p-4 font-medium text-brand">Đã đóng báo cáo. Người gửi xem được kết quả.</p>}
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
        {total === 0 ? "Không có báo cáo nào." : `Có ${formatNumber(total)} báo cáo${status === "open" ? ", tin bị nhiều người báo cáo nhất ở trên" : ", mới nhất ở trên"}.`}
        {total > items.length && ` Đang hiện ${items.length} báo cáo.`}
      </p>
      <ul className="mt-4 grid gap-3 empty:hidden">
        {status === "open"
          ? groupReports(items).map((group) => <ReportGroupCard key={group.key} group={group} />)
          : items.map((report) => (
            <li key={report.id} className="rounded-lg border border-line bg-white p-4">
              <ReportedListing {...report} />
              <div className="mt-2"><ReportBody report={report} /></div>
            </li>
          ))}
      </ul>
    </main>
  );
}
