import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { ReportStore } from "../../core/listings/ports";
import type { Database } from "./client";
import { adminActions, listings, profiles, reports } from "./schema";
import { isUuid } from "./uuid";
import { isVisible } from "./visible-listing";

export function createReportStore(db: Database): ReportStore {
  return {
    async add(reporterId, listingId, report) {
      if (!isUuid(listingId)) return "not_found";
      const [listing] = await db
        .select({ ownerId: listings.ownerId, title: listings.title })
        .from(listings)
        .where(and(eq(listings.id, listingId), isVisible, eq(listings.isSample, false)));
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
          status: reports.status, createdAt: reports.createdAt, note: reports.note,
        })
        .from(reports)
        .leftJoin(listings, and(eq(listings.id, reports.listingId), isVisible))
        .where(eq(reports.reporterId, reporterId))
        .orderBy(desc(reports.createdAt), desc(reports.id))
        .limit(limit);
      return rows.map((row) => ({ ...row, details: row.details ?? "" }));
    },

    async list({ status, limit }) {
      const [reporters, landlords, handlers] = [alias(profiles, "reporters"), alias(profiles, "landlords"), alias(profiles, "handlers")];
      const inStatus = eq(reports.status, status);
      const order = status === "open" ? [asc(reports.createdAt), asc(reports.id)] : [desc(reports.handledAt), desc(reports.createdAt), desc(reports.id)];
      const [rows, total] = await Promise.all([
        db
          .select({
            id: reports.id, listingId: reports.listingId, listingTitle: reports.listingTitle, listingStatus: listings.status, landlordName: landlords.fullName,
            reporterName: reporters.fullName, reason: reports.reason, details: reports.details, status: reports.status, createdAt: reports.createdAt,
            note: reports.note, handlerName: handlers.fullName, handledAt: reports.handledAt,
          })
          .from(reports)
          .leftJoin(listings, eq(listings.id, reports.listingId))
          .leftJoin(landlords, eq(landlords.id, listings.ownerId))
          .leftJoin(reporters, eq(reporters.id, reports.reporterId))
          .leftJoin(handlers, eq(handlers.id, reports.handledBy))
          .where(inStatus)
          .orderBy(...order)
          .limit(limit),
        db.$count(reports, inStatus),
      ]);
      return { items: rows.map((row) => ({ ...row, details: row.details ?? "" })), total };
    },

    async close(adminId, ids, outcome, note) {
      const valid = ids.filter(isUuid);
      if (valid.length === 0) return 0;
      return db.transaction(async (tx) => {
        const closed = await tx
          .update(reports)
          .set({ status: outcome, note, handledBy: adminId, handledAt: new Date() })
          .where(and(inArray(reports.id, valid), eq(reports.status, "open")))
          .returning({ listingId: reports.listingId, listingTitle: reports.listingTitle });
        if (closed.length === 0) return 0;
        const action = outcome === "resolved" ? "resolve_reports" : "dismiss_reports";
        const perListing = new Map(closed.map((row) => [row.listingId ?? row.listingTitle, row]));
        await tx.insert(adminActions).values([...perListing.values()].map((row) => ({ ...row, adminId, action, note }) as const));
        return closed.length;
      });
    },
  };
}
