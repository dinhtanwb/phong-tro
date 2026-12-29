import { and, asc, between, count, desc, eq, inArray, isNull, ne, sql, type SQL, type SQLWrapper } from "drizzle-orm";
import type { PgUpdateSetSource } from "drizzle-orm/pg-core";
import type { UserRole } from "../../core/accounts/roles";
import type { AdminAction } from "../../core/listings/admin-log";
import { BLOCKABLE_STATUSES } from "../../core/listings/block-listing";
import type { ReviewStore } from "../../core/listings/ports";
import type { ListingStatus, WeekStats } from "../../core/listings/types";
import type { Database } from "./client";
import { findDetail } from "./listing-repository";
import { adminActions, listingImages, listingPreviousVersions, listings, profiles, reports } from "./schema";
import { matchesWords } from "./search-text";
import { isUuid } from "./uuid";

const isReal = eq(listings.isSample, false);
const isWaiting = and(eq(listings.status, "pending"), isReal)!;

// PostgreSQL lưu tới phần triệu giây, Date của JavaScript chỉ tới phần nghìn.
const isVersion = (seen: Date) => sql`date_trunc('milliseconds', ${listings.updatedAt}) = ${seen.toISOString()}::timestamptz`;
/** Gắn, gỡ nhãn hay ẩn tin vi phạm không phải là chủ trọ cập nhật tin. */
const keepUpdatedAt = { updatedAt: sql`${listings.updatedAt}` };

export function createReviewStore(db: Database): ReviewStore {
  type Change = { adminId: string; id: string; action: AdminAction; set: PgUpdateSetSource<typeof listings>; when: SQL | undefined; note?: string };

  /** Đổi tin và ghi nhật ký trong cùng một giao dịch, nên không có thao tác nào thiếu nhật ký hoặc ngược lại. */
  async function change({ adminId, id, action, set, when, note }: Change) {
    if (!isUuid(id)) return false;
    return db.transaction(async (tx) => {
      const [row] = await tx.update(listings).set(set).where(and(eq(listings.id, id), isReal, when)).returning({ title: listings.title });
      if (!row) return false;
      await tx.insert(adminActions).values({ adminId, action, listingId: id, listingTitle: row.title, note });
      return true;
    });
  }

  /** Chỉ đổi được bản admin đã xem, nên hai admin xử lý cùng lúc thì chỉ người đầu tiên thành công. */
  const changeSeen = async (seen: Date, { when, ...rest }: Change) => !Number.isNaN(seen.getTime()) && change({ ...rest, when: and(when, isVersion(seen)) });

  const selectRows = () =>
    db
      .select({
        id: listings.id, title: listings.title, status: listings.status, monthlyRent: listings.monthlyRent, street: listings.street, ward: listings.ward,
        createdAt: listings.createdAt, coverImageKey: listingImages.storageKey, landlordName: profiles.fullName,
      })
      .from(listings)
      .innerJoin(profiles, eq(profiles.id, listings.ownerId))
      .leftJoin(listingImages, and(eq(listingImages.listingId, listings.id), eq(listingImages.position, 0)));

  return {
    async overview() {
      const [statuses, [listing], roles] = await Promise.all([
        db.select({ status: listings.status, total: count() }).from(listings).where(isReal).groupBy(listings.status),
        db
          .select({
            verified: sql<number>`count(*) filter (where ${listings.status} = 'published' and ${listings.isVerified})`.mapWith(Number),
            withoutLocation: sql<number>`count(*) filter (where ${listings.status} = 'published' and ${listings.latitude} is null)`.mapWith(Number),
            // Tin chờ duyệt chỉ đổi khi chủ trọ gửi hoặc sửa, nên ngày cập nhật là lúc bắt đầu chờ.
            waitingSince: sql<Date | null>`min(${listings.updatedAt}) filter (where ${listings.status} = 'pending')`.mapWith(listings.updatedAt),
          })
          .from(listings)
          .where(isReal),
        db.select({ role: profiles.role, total: count() }).from(profiles).where(eq(profiles.isSample, false)).groupBy(profiles.role),
      ]);
      const inStatus = (status: ListingStatus) => statuses.find((row) => row.status === status)?.total ?? 0;
      const inRole = (role: UserRole) => roles.find((row) => row.role === role)?.total ?? 0;
      const { waitingSince, ...published } = listing!;
      return {
        byStatus: { pending: inStatus("pending"), published: inStatus("published"), rejected: inStatus("rejected"), rented: inStatus("rented"), hidden: inStatus("hidden"), blocked: inStatus("blocked") },
        waitingSince, published, people: { renters: inRole("renter"), landlords: inRole("landlord") },
      };
    },

    async weeklyStats({ weeks, now }) {
      const zone = sql.raw("'Asia/Ho_Chi_Minh'");
      const inWeek = (column: SQLWrapper) => sql`${column} >= monday at time zone ${zone} and ${column} < (monday + interval '1 week') at time zone ${zone}`;
      const actions = (action: AdminAction) => sql`(select count(*)::int from ${adminActions} where ${adminActions.action} = ${action} and ${inWeek(adminActions.createdAt)})`;
      const rows = await db.execute<WeekStats>(sql`
        select to_char(monday, 'YYYY-MM-DD') as monday,
          (select count(*)::int from ${listings} where ${isReal} and ${inWeek(listings.createdAt)}) as submitted,
          ${actions("approve")} as approved, ${actions("reject")} as rejected, ${actions("block")} as blocked,
          (select count(*)::int from ${reports} where ${inWeek(reports.createdAt)}) as reported
        from (
          select date_trunc('week', ${now.toISOString()}::timestamptz at time zone ${zone}) - week * interval '1 week' as monday
          from generate_series(0, ${weeks}::int - 1) as week
        ) as calendar
        order by calendar.monday desc`);
      return [...rows];
    },

    async search({ text, status, limit }) {
      const matches = and(isReal, status && eq(listings.status, status), matchesWords(text, [listings.title, profiles.fullName, profiles.phone]));
      const [items, [row]] = await Promise.all([
        selectRows().where(matches).orderBy(desc(listings.createdAt), desc(listings.id)).limit(limit),
        db.select({ value: count() }).from(listings).innerJoin(profiles, eq(profiles.id, listings.ownerId)).where(matches),
      ]);
      return { items, total: row?.value ?? 0 };
    },

    async find(id) {
      if (!isUuid(id)) return null;
      const [[row], detail] = await Promise.all([
        db.select({ status: listings.status, rejectionReason: listings.rejectionReason, blockedReason: listings.blockedReason, ownerId: listings.ownerId, isOwnerLocked: sql<boolean>`${profiles.lockedAt} is not null` })
          .from(listings).innerJoin(profiles, eq(profiles.id, listings.ownerId)).where(and(eq(listings.id, id), isReal)),
        findDetail(db, id, isReal),
      ]);
      return row && detail ? { ...row, rejectionReason: row.status === "rejected" ? row.rejectionReason : null, detail } : null;
    },

    async findOwnerContact(id) {
      if (!isUuid(id)) return null;
      const [row] = await db
        .select({ email: profiles.email, fullName: profiles.fullName, title: listings.title })
        .from(listings)
        .innerJoin(profiles, eq(profiles.id, listings.ownerId))
        .where(and(eq(listings.id, id), isReal, eq(profiles.emailVerified, true), isNull(profiles.lockedAt)));
      return row?.email ? { ...row, email: row.email } : null;
    },

    listPending: () =>
      selectRows()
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

    async comparableRents({ exceptId, roomType, ward, minArea, maxArea }) {
      const group = (condition: SQL) => ({
        total: sql<number>`count(*) filter (where ${condition})`.mapWith(Number),
        samples: sql<number>`count(*) filter (where ${condition} and ${listings.isSample})`.mapWith(Number),
        median: sql<number>`coalesce(percentile_cont(0.5) within group (order by ${listings.monthlyRent}) filter (where ${condition}), 0)`.mapWith(Number),
      });
      const [row] = await db
        .select({ ward: group(eq(listings.ward, ward)), city: group(sql`true`) })
        .from(listings)
        .where(and(eq(listings.status, "published"), eq(listings.roomType, roomType), ne(listings.id, exceptId), between(listings.areaSqm, minArea, maxArea)));
      return row!;
    },

    approve: (adminId, id, seen) => changeSeen(seen, { adminId, id, action: "approve", set: { status: "published" }, when: isWaiting }),

    reject: (adminId, id, seen, reason) =>
      changeSeen(seen, { adminId, id, action: "reject", set: { status: "rejected", rejectionReason: reason }, when: isWaiting, note: reason }),

    verify: (adminId, id, seen) =>
      changeSeen(seen, { adminId, id, action: "verify", set: { isVerified: true, ...keepUpdatedAt }, when: and(eq(listings.status, "published"), eq(listings.isVerified, false)) }),

    unverify: (adminId, id) => change({ adminId, id, action: "unverify", set: { isVerified: false, ...keepUpdatedAt }, when: eq(listings.isVerified, true) }),

    block: (adminId, id, reason) =>
      change({
        adminId, id, action: "block", note: reason, when: inArray(listings.status, [...BLOCKABLE_STATUSES]),
        // Trong câu lệnh update, vế phải đọc giá trị cũ, nên đây là trạng thái trước khi ẩn.
        set: { status: "blocked", blockedReason: reason, blockedFrom: sql`${listings.status}`, ...keepUpdatedAt },
      }),

    unblock: (adminId, id) =>
      change({
        adminId, id, action: "unblock", when: eq(listings.status, "blocked"),
        // Không rõ trạng thái cũ thì về "hidden", để chủ trọ tự quyết định có hiện lại không.
        set: { status: sql`coalesce(${listings.blockedFrom}, 'hidden')`, blockedReason: null, blockedFrom: null, ...keepUpdatedAt },
      }),

    async listActions({ listingId, limit, offset = 0 }) {
      if (listingId !== undefined && !isUuid(listingId)) return [];
      return db
        .select({
          id: adminActions.id, action: adminActions.action, adminName: profiles.fullName, listingId: adminActions.listingId,
          listingTitle: adminActions.listingTitle, memberId: adminActions.memberId, memberName: adminActions.memberName, note: adminActions.note, createdAt: adminActions.createdAt,
        })
        .from(adminActions)
        .leftJoin(profiles, eq(profiles.id, adminActions.adminId))
        .where(listingId === undefined ? undefined : eq(adminActions.listingId, listingId))
        .orderBy(desc(adminActions.createdAt), desc(adminActions.id))
        .limit(limit)
        .offset(offset);
    },
  };
}
