import { and, asc, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { ReportStore } from "../../core/listings/ports";
import type { Database } from "./client";
import { listings, profiles, reports } from "./schema";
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

    async list({ status, limit }) {
      const [reporters, landlords] = [alias(profiles, "reporters"), alias(profiles, "landlords")];
      const inStatus = eq(reports.status, status);
      const order = status === "open" ? asc : desc;
      const [rows, total] = await Promise.all([
        db
          .select({
            id: reports.id, listingId: reports.listingId, listingTitle: reports.listingTitle, listingStatus: listings.status, landlordName: landlords.fullName,
            reporterName: reporters.fullName, reason: reports.reason, details: reports.details, status: reports.status, createdAt: reports.createdAt,
          })
          .from(reports)
          .leftJoin(listings, eq(listings.id, reports.listingId))
          .leftJoin(landlords, eq(landlords.id, listings.ownerId))
          .leftJoin(reporters, eq(reporters.id, reports.reporterId))
          .where(inStatus)
          .orderBy(order(reports.createdAt), order(reports.id))
          .limit(limit),
        db.$count(reports, inStatus),
      ]);
      return { items: rows.map((row) => ({ ...row, details: row.details ?? "" })), total };
    },
  };
}
