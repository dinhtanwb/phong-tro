import { and, desc, eq, sql } from "drizzle-orm";
import type { FavoriteStore } from "../../core/listings/ports";
import type { Database } from "./client";
import { favorites, listings } from "./schema";
import { isUuid } from "./uuid";
import { isVisible } from "./visible-listing";

/** Câu lệnh nào cũng kèm điều kiện người lưu. */
export function createFavoriteStore(db: Database): FavoriteStore {
  return {
    list: (profileId) =>
      db
        .select({
          id: listings.id, status: listings.status, title: listings.title, savedAt: favorites.createdAt, monthlyRent: listings.monthlyRent,
          knownRent: favorites.knownRent, knownRented: favorites.knownRented, note: favorites.note,
        })
        .from(favorites)
        .innerJoin(listings, eq(listings.id, favorites.listingId))
        .where(eq(favorites.profileId, profileId))
        .orderBy(desc(favorites.createdAt), desc(listings.id)),

    async setNote(profileId, listingId, note) {
      if (!isUuid(listingId)) return false;
      const rows = await db
        .update(favorites)
        .set({ note })
        .where(and(eq(favorites.profileId, profileId), eq(favorites.listingId, listingId)))
        .returning({ id: favorites.listingId });
      return rows.length > 0;
    },

    async markSeen(profileId) {
      await db
        .update(favorites)
        .set({
          // Tin đang ẩn hoặc chờ duyệt thì giữ nguyên điều đã biết, vì người lưu chưa được báo gì.
          knownRent: sql`case when ${listings.status} = 'published' then ${listings.monthlyRent} else ${favorites.knownRent} end`,
          knownRented: sql`case ${listings.status} when 'rented' then true when 'published' then false else ${favorites.knownRented} end`,
        })
        .from(listings)
        .where(and(eq(favorites.profileId, profileId), eq(listings.id, favorites.listingId)));
    },

    async add(profileId, listingId, max) {
      if (!isUuid(listingId)) return "not_found";
      const [listing] = await db.select({ rent: listings.monthlyRent }).from(listings).where(and(eq(listings.id, listingId), isVisible));
      if (!listing) return "not_found";
      const mine = eq(favorites.profileId, profileId);
      if ((await db.$count(favorites, and(mine, eq(favorites.listingId, listingId)))) > 0) return "saved";
      if ((await db.$count(favorites, mine)) >= max) return "too_many";
      await db.insert(favorites).values({ profileId, listingId, knownRent: listing.rent }).onConflictDoNothing();
      return "saved";
    },

    async remove(profileId, listingId) {
      if (!isUuid(listingId)) return;
      await db.delete(favorites).where(and(eq(favorites.profileId, profileId), eq(favorites.listingId, listingId)));
    },
  };
}
