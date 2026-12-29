import { and, desc, eq } from "drizzle-orm";
import type { ReportStore } from "../../core/listings/ports";
import type { Database } from "./client";
import { listings, reports } from "./schema";
import { isUuid } from "./uuid";

export function createReportStore(db: Database): ReportStore {
  return {
    async add(reporterId, listingId, report) {
      if (!isUuid(listingId)) return "not_found";
      const [listing] = await db
        .select({ ownerId: listings.ownerId, title: listings.title })
        .from(listings)
        .where(and(eq(listings.id, listingId), eq(listings.status, "published"), eq(listings.isSample, false)));
      if (!listing) return "not_found";
      if (listing.ownerId === reporterId) return "own_listing";
      // Ràng buộc trong cơ sở dữ liệu quyết định, nên bấm hai lần cùng lúc cũng chỉ có một báo cáo.
      const rows = await db.insert(reports).values({ ...report, reporterId, listingId, listingTitle: listing.title }).onConflictDoNothing().returning({ id: reports.id });
      return rows.length > 0 ? "sent" : "duplicate";
    },

    async listByReporter(reporterId, limit) {
      const rows = await db
        // Lấy mã tin từ bảng tin đang hiển thị, nên tin đã ẩn thì thành null.
        .select({
          id: reports.id, listingId: listings.id, listingTitle: reports.listingTitle, reason: reports.reason, details: reports.details,
          status: reports.status, createdAt: reports.createdAt,
        })
        .from(reports)
        .leftJoin(listings, and(eq(listings.id, reports.listingId), eq(listings.status, "published")))
        .where(eq(reports.reporterId, reporterId))
        .orderBy(desc(reports.createdAt), desc(reports.id))
        .limit(limit);
      return rows.map((row) => ({ ...row, details: row.details ?? "" }));
    },
  };
}
