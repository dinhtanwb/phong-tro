import { and, desc, eq } from "drizzle-orm";
import type { SavedFilterStore } from "../../core/listings/ports";
import type { Database } from "./client";
import { savedFilters } from "./schema";
import { isUuid } from "./uuid";

/** Câu lệnh nào cũng kèm điều kiện người lưu. */
export function createSavedFilterStore(db: Database): SavedFilterStore {
  return {
    list: (profileId) =>
      db
        .select({ id: savedFilters.id, name: savedFilters.name, query: savedFilters.query, createdAt: savedFilters.createdAt })
        .from(savedFilters)
        .where(eq(savedFilters.profileId, profileId))
        .orderBy(desc(savedFilters.createdAt), desc(savedFilters.id)),

    async add(profileId, { name, query }, max) {
      const mine = eq(savedFilters.profileId, profileId);
      if ((await db.$count(savedFilters, and(mine, eq(savedFilters.query, query)))) > 0) return "saved";
      if ((await db.$count(savedFilters, mine)) >= max) return "too_many";
      await db.insert(savedFilters).values({ profileId, name, query }).onConflictDoNothing();
      return "saved";
    },

    async remove(profileId, id) {
      if (!isUuid(id)) return;
      await db.delete(savedFilters).where(and(eq(savedFilters.id, id), eq(savedFilters.profileId, profileId)));
    },
  };
}
