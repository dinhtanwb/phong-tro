import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { contentOf } from "../../core/listings/compare-versions";
import { EDITABLE_STATUSES, isEditable } from "../../core/listings/edit-listing";
import { LOCATABLE_STATUSES } from "../../core/listings/set-location";
import type { OwnListingStore } from "../../core/listings/ports";
import type { Database } from "./client";
import { insertListingParts } from "./listing-parts";
import { findDetail } from "./listing-repository";
import { listingAmenities, listingFees, listingImages, listingPreviousVersions, listings } from "./schema";
import { isUuid } from "./uuid";

/** Câu lệnh nào cũng kèm điều kiện chủ sở hữu. */
export function createOwnListingStore(db: Database): OwnListingStore {
  return {
    list: (ownerId) =>
      db
        .select({
          id: listings.id, title: listings.title, status: listings.status, monthlyRent: listings.monthlyRent,
          street: listings.street, ward: listings.ward, createdAt: listings.createdAt, viewCount: listings.viewCount,
          hasLocation: sql<boolean>`${listings.latitude} is not null`, coverImageKey: listingImages.storageKey,
        })
        .from(listings)
        .leftJoin(listingImages, and(eq(listingImages.listingId, listings.id), eq(listingImages.position, 0)))
        .where(eq(listings.ownerId, ownerId))
        .orderBy(desc(listings.createdAt), desc(listings.id)),

    async find(ownerId, id) {
      if (!isUuid(id)) return null;
      const [row] = await db
        .select({ status: listings.status, rejectionReason: listings.rejectionReason, blockedReason: listings.blockedReason })
        .from(listings)
        .where(and(eq(listings.id, id), eq(listings.ownerId, ownerId)));
      const detail = row && (await findDetail(db, id, eq(listings.ownerId, ownerId)));
      if (!detail) return null;
      // Lý do của lần từ chối trước không còn đúng khi tin đã sang trạng thái khác.
      return { ...row, rejectionReason: row.status === "rejected" ? row.rejectionReason : null, detail };
    },

    async update(ownerId, id, { fees, imageKeys, amenityCodes, ...columns }, status) {
      if (!isUuid(id)) return false;
      const from = status === "pending" ? EDITABLE_STATUSES : [status];
      return db.transaction(async (tx) => {
        const isOwned = and(eq(listings.id, id), eq(listings.ownerId, ownerId))!;
        // Khóa tin trước, để bản cũ lưu lại đúng là bản ngay trước lần sửa này.
        const [before] = await tx.select({ status: listings.status, rejectionReason: listings.rejectionReason }).from(listings).where(isOwned).for("update");
        // Đang chờ duyệt mà sửa tiếp thì admin chưa xem bản đó, nên vẫn giữ bản cũ hơn.
        const old = status === "pending" && before && before.status !== "pending" && isEditable(before.status) ? await findDetail(tx, id, isOwned) : null;
        if (before && old) {
          const version = { content: contentOf(old), rejectionReason: before.status === "rejected" ? before.rejectionReason : null, createdAt: new Date() };
          await tx.insert(listingPreviousVersions).values({ listingId: id, ...version }).onConflictDoUpdate({ target: listingPreviousVersions.listingId, set: version });
        }
        const [row] = await tx
          .update(listings)
          .set({ ...columns, status, rejectionReason: null })
          .where(and(isOwned, inArray(listings.status, [...from])))
          .returning({ id: listings.id });
        if (!row) return false;
        for (const table of [listingFees, listingImages, listingAmenities]) await tx.delete(table).where(eq(table.listingId, id));
        await insertListingParts(tx, id, { fees, imageKeys, amenityCodes });
        return true;
      });
    },

    async changeStatus(ownerId, id, from, to) {
      if (!isUuid(id)) return false;
      const rows = await db
        .update(listings)
        .set({ status: to })
        .where(and(eq(listings.id, id), eq(listings.ownerId, ownerId), inArray(listings.status, [...from])))
        .returning({ id: listings.id });
      return rows.length > 0;
    },

    async setLocation(ownerId, id, { latitude, longitude }) {
      if (!isUuid(id)) return false;
      const rows = await db
        .update(listings)
        .set({ latitude, longitude })
        .where(and(eq(listings.id, id), eq(listings.ownerId, ownerId), inArray(listings.status, [...LOCATABLE_STATUSES])))
        .returning({ id: listings.id });
      return rows.length > 0;
    },

    async remove(ownerId, id) {
      if (!isUuid(id)) return [];
      return db.transaction(async (tx) => {
        // Khóa tin trước, để không sót ảnh khi tin đang được sửa ở nơi khác.
        const [row] = await tx.select({ id: listings.id }).from(listings).where(and(eq(listings.id, id), eq(listings.ownerId, ownerId))).for("update");
        if (!row) return [];
        const images = await tx.select({ key: listingImages.storageKey }).from(listingImages).where(eq(listingImages.listingId, id));
        await tx.delete(listings).where(and(eq(listings.id, id), eq(listings.ownerId, ownerId)));
        return images.map(({ key }) => key);
      });
    },
  };
}
