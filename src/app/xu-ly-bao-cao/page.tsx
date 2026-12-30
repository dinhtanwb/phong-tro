import type { Metadata } from "next";
import { groupReports } from "@/core/listings/group-reports";
import { REPORT_STATUSES } from "@/core/listings/reports";
import { getReports } from "@/server/container";
import { formatNumber, reportStatusLabels } from "../labels";
import { AccountPage, Notice, PageHeader, PillNav } from "../page-shell";
import { requirePage } from "../require-page";
import { ReportBody, ReportedListing, ReportGroupCard } from "./report-group";

export const metadata: Metadata = { title: "Xử lý báo cáo | Phòng trọ TP.HCM" };

const LIMIT = 500;

export default async function ReceivedReportsPage({ searchParams }: PageProps<"/xu-ly-bao-cao">) {
  const user = await requirePage("/xu-ly-bao-cao");
  const { trang_thai, da_dong } = await searchParams;
  const status = REPORT_STATUSES.find((value) => value === trang_thai) ?? "open";
  const { items, total } = await getReports().list({ status, limit: LIMIT });
  return (
    <AccountPage page="/xu-ly-bao-cao" role={user.role}>
      <PageHeader title="Xử lý báo cáo" />
      {da_dong === "1" && <Notice>Đã đóng báo cáo. Người gửi xem được kết quả.</Notice>}
      <PillNav
        label="Lọc báo cáo theo trạng thái"
        items={REPORT_STATUSES.map((value) => ({ href: value === "open" ? "/xu-ly-bao-cao" : `/xu-ly-bao-cao?trang_thai=${value}`, text: reportStatusLabels[value], isOn: value === status }))}
      />
      <p className="mt-4 text-muted">
        {total === 0 ? "Không có báo cáo nào." : `Có ${formatNumber(total)} báo cáo${status === "open" ? ", tin bị nhiều người báo cáo nhất ở trên" : ", mới nhất ở trên"}.`}
        {total > items.length && ` Đang hiện ${items.length} báo cáo.`}
      </p>
      <ul className="mt-5 grid items-start gap-4 empty:hidden xl:grid-cols-2">
        {status === "open"
          ? groupReports(items).map((group) => <ReportGroupCard key={group.key} group={group} />)
          : items.map((report) => (
            <li key={report.id} className="card min-w-0 p-5">
              <ReportedListing {...report} />
              <div className="mt-2"><ReportBody report={report} /></div>
            </li>
          ))}
      </ul>
    </AccountPage>
  );
}
