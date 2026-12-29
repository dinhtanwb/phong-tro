import { and, eq } from "drizzle-orm";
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
  };
}
