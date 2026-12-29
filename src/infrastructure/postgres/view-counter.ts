import { and, eq, ne, sql } from "drizzle-orm";
import type { ViewCounter } from "../../core/listings/ports";
import type { Database } from "./client";
import { listings } from "./schema";
import { isUuid } from "./uuid";
import { isVisible } from "./visible-listing";

export const createViewCounter = (db: Database): ViewCounter => ({
  async add(id, viewerId) {
    if (!isUuid(id)) return;
    await db
      .update(listings)
      // Giữ nguyên updated_at: có người xem không phải là tin được cập nhật.
      .set({ viewCount: sql`${listings.viewCount} + 1`, updatedAt: sql`${listings.updatedAt}` })
      .where(and(eq(listings.id, id), isVisible, viewerId ? ne(listings.ownerId, viewerId) : undefined));
  },
});
