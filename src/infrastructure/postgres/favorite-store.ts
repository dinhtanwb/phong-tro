import { and, desc, eq } from "drizzle-orm";
import type { FavoriteStore } from "../../core/listings/ports";
import type { Database } from "./client";
import { favorites, listings } from "./schema";
import { isUuid } from "./uuid";

/** Câu lệnh nào cũng kèm điều kiện người lưu. */
export function createFavoriteStore(db: Database): FavoriteStore {
  return {
    list: (profileId) =>
      db
        .select({ id: listings.id, status: listings.status, title: listings.title, savedAt: favorites.createdAt })
        .from(favorites)
        .innerJoin(listings, eq(listings.id, favorites.listingId))
        .where(eq(favorites.profileId, profileId))
        .orderBy(desc(favorites.createdAt), desc(listings.id)),

    async listIds(profileId) {
      const rows = await db.select({ id: favorites.listingId }).from(favorites).where(eq(favorites.profileId, profileId)).orderBy(desc(favorites.createdAt));
      return rows.map(({ id }) => id);
    },

    async add(profileId, listingId, max) {
      if (!isUuid(listingId)) return "not_found";
      const [listing] = await db.select({ id: listings.id }).from(listings).where(and(eq(listings.id, listingId), eq(listings.status, "published")));
      if (!listing) return "not_found";
      const mine = eq(favorites.profileId, profileId);
      if ((await db.$count(favorites, and(mine, eq(favorites.listingId, listingId)))) > 0) return "saved";
      if ((await db.$count(favorites, mine)) >= max) return "too_many";
      await db.insert(favorites).values({ profileId, listingId }).onConflictDoNothing();
      return "saved";
    },

    async remove(profileId, listingId) {
      if (!isUuid(listingId)) return;
      await db.delete(favorites).where(and(eq(favorites.profileId, profileId), eq(favorites.listingId, listingId)));
    },
  };
}
