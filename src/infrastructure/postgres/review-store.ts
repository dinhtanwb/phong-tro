import { and, asc, eq, sql } from "drizzle-orm";
import type { ReviewStore } from "../../core/listings/ports";
import type { Database } from "./client";
import { findDetail } from "./listing-repository";
import { listingImages, listingPreviousVersions, listings, profiles } from "./schema";
import { isUuid } from "./uuid";

const isWaiting = and(eq(listings.status, "pending"), eq(listings.isSample, false))!;

// PostgreSQL lưu tới phần triệu giây, Date của JavaScript chỉ tới phần nghìn.
const isVersion = (seen: Date) => sql`date_trunc('milliseconds', ${listings.updatedAt}) = ${seen.toISOString()}::timestamptz`;
/** Gắn hay gỡ nhãn không phải là chủ trọ cập nhật tin. */
const keepUpdatedAt = { updatedAt: sql`${listings.updatedAt}` };

export function createReviewStore(db: Database): ReviewStore {
  /** Chỉ đổi được tin còn chờ duyệt và chưa bị sửa từ lúc admin mở xem, nên hai admin xử lý cùng lúc thì chỉ người đầu tiên thành công. */
  async function decide(id: string, seen: Date, change: { status: "published" } | { status: "rejected"; rejectionReason: string }) {
    if (!isUuid(id) || Number.isNaN(seen.getTime())) return false;
    return (await db.update(listings).set(change).where(and(eq(listings.id, id), isWaiting, isVersion(seen))).returning({ id: listings.id })).length > 0;
  }

  return {
    listPending: () =>
      db
        .select({
          id: listings.id, title: listings.title, monthlyRent: listings.monthlyRent, street: listings.street, ward: listings.ward,
          createdAt: listings.createdAt, coverImageKey: listingImages.storageKey, landlordName: profiles.fullName,
        })
        .from(listings)
        .innerJoin(profiles, eq(profiles.id, listings.ownerId))
        .leftJoin(listingImages, and(eq(listingImages.listingId, listings.id), eq(listingImages.position, 0)))
        .where(isWaiting)
        .orderBy(asc(listings.createdAt), asc(listings.id)),

    findPending: (id) => findDetail(db, id, isWaiting),

    async findPrevious(id) {
      if (!isUuid(id)) return null;
      const [row] = await db
        .select({ content: listingPreviousVersions.content, rejectionReason: listingPreviousVersions.rejectionReason })
        .from(listingPreviousVersions)
        .innerJoin(listings, eq(listings.id, listingPreviousVersions.listingId))
        .where(and(eq(listings.id, id), isWaiting));
      return row ?? null;
    },

    approve: (id, seen) => decide(id, seen, { status: "published" }),

    reject: (id, seen, reason) => decide(id, seen, { status: "rejected", rejectionReason: reason }),

    async verify(id, seen) {
      if (!isUuid(id) || Number.isNaN(seen.getTime())) return false;
      const rows = await db
        .update(listings)
        .set({ isVerified: true, ...keepUpdatedAt })
        .where(and(eq(listings.id, id), eq(listings.status, "published"), eq(listings.isSample, false), isVersion(seen)))
        .returning({ id: listings.id });
      return rows.length > 0;
    },

    async unverify(id) {
      if (!isUuid(id)) return false;
      const rows = await db
        .update(listings)
        .set({ isVerified: false, ...keepUpdatedAt })
        .where(and(eq(listings.id, id), eq(listings.isSample, false)))
        .returning({ id: listings.id });
      return rows.length > 0;
    },
  };
}
