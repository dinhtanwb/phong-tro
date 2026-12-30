import Link from "next/link";
import { isBlockable } from "@/core/listings/block-listing";
import type { ReportGroup } from "@/core/listings/group-reports";
import type { ReceivedReport } from "@/core/listings/reports";
import { BlockForm } from "../quan-ly-tin/block-form";
import { CloseForm } from "./close-form";
import { formatDate, listingStatusLabels, reportReasonLabels } from "../labels";

export function ReportedListing({ listingId, listingTitle, listingStatus, landlordName }: Pick<ReceivedReport, "listingId" | "listingTitle" | "listingStatus" | "landlordName">) {
  return (
    <>
      {listingId
        ? <Link href={`/quan-ly-tin/${listingId}`} className="inline-flex min-h-12 max-w-full items-center font-semibold text-ink underline underline-offset-4 hover:text-brand"><span className="min-w-0 break-words">{listingTitle}</span></Link>
        : <p className="break-words font-semibold">{listingTitle} <span className="font-normal text-muted">(tin đã xóa)</span></p>}
      {listingStatus && <p className="break-words text-sm text-muted">Tin của {landlordName}, {listingStatusLabels[listingStatus].toLowerCase()}</p>}
    </>
  );
}

export function ReportBody({ report: { reporterName, reason, details, createdAt, note, handlerName, handledAt } }: { report: ReceivedReport }) {
  return (
    <>
      <p className="font-medium">{reportReasonLabels[reason]}</p>
      {details && <p className="whitespace-pre-line break-words">{details}</p>}
      <p className="mt-1 break-words text-sm text-muted">{reporterName ?? "Tài khoản đã xóa"}, gửi ngày {formatDate(createdAt)}</p>
      {handledAt && <p className="break-words text-sm text-muted">{handlerName ?? "Tài khoản đã xóa"}, đóng ngày {formatDate(handledAt)}</p>}
      {note && <p className="mt-1 whitespace-pre-line break-words"><span className="font-medium">Ghi chú:</span> {note}</p>}
    </>
  );
}

/** Mọi báo cáo đang chờ về một tin. */
export function ReportGroupCard({ group }: { group: ReportGroup }) {
  const { reports, reasons, listingId, listingTitle, listingStatus, landlordName } = group;
  return (
    <li className="card min-w-0 p-5">
      <ReportedListing listingId={listingId} listingTitle={listingTitle} listingStatus={listingStatus} landlordName={landlordName} />
      {reports.length > 1 && (
        <p className="mt-2 font-medium text-red-700">{reports.length} người báo cáo: {reasons.map(({ reason, total }) => `${reportReasonLabels[reason].toLowerCase()} (${total})`).join(", ")}</p>
      )}
      <ul className="mt-2 divide-y divide-line border-t border-line">
        {reports.map((report) => <li key={report.id} className="py-3"><ReportBody report={report} /></li>)}
      </ul>
      {listingId && listingStatus === "pending" && <p className="text-sm text-muted">Tin đang chờ duyệt lại, người thuê không thấy. Còn vi phạm thì bạn từ chối tin.</p>}
      {listingId && listingStatus && isBlockable(listingStatus) && <BlockForm id={listingId} />}
      <CloseForm ids={reports.map(({ id }) => id)} />
    </li>
  );
}
