import { REPORT_REASONS, type ReceivedReport, type ReportReason } from "./reports";

export type ReportGroup = Pick<ReceivedReport, "listingId" | "listingTitle" | "listingStatus" | "landlordName"> & {
  /** Dùng làm key: id của tin, hoặc id của báo cáo nếu tin đã xóa. */
  key: string;
  /** Giữ thứ tự đưa vào. */
  reports: ReceivedReport[];
  /** Lý do nhiều người chọn nhất trước. */
  reasons: { reason: ReportReason; total: number }[];
};

/** Gom báo cáo về cùng một tin. Tin bị nhiều người báo cáo nhất trước, bằng nhau thì giữ thứ tự đưa vào. Tin đã xóa thì không biết hai báo cáo có cùng tin không, nên để riêng. */
export function groupReports(items: readonly ReceivedReport[]): ReportGroup[] {
  const groups = new Map<string, ReceivedReport[]>();
  for (const item of items) {
    const key = item.listingId ?? item.id;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups]
    .map(([key, reports]) => {
      // Chủ trọ có thể đã đổi tiêu đề, nên lấy tiêu đề ở báo cáo mới nhất.
      const { listingId, listingTitle, listingStatus, landlordName } = reports.at(-1)!;
      const reasons = REPORT_REASONS.map((reason) => ({ reason, total: reports.filter((report) => report.reason === reason).length }))
        .filter(({ total }) => total > 0)
        .toSorted((a, b) => b.total - a.total);
      return { key, listingId, listingTitle, listingStatus, landlordName, reports, reasons };
    })
    .toSorted((a, b) => b.reports.length - a.reports.length);
}
