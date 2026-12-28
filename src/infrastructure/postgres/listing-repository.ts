import { and, count, desc, eq } from "drizzle-orm";
import type { ListingRepository } from "../../core/listings/ports";
import type { Database } from "./client";
import { listingImages, listings } from "./schema";

const isPublished = eq(listings.status, "published");

export function createPostgresListingRepository(db: Database): ListingRepository {
  return {
    async countPublished() {
      const [row] = await db.select({ value: count() }).from(listings).where(isPublished);
      return row?.value ?? 0;
    },

    findLatestPublished(limit) {
      return db
        .select({
          id: listings.id,
          title: listings.title,
          roomType: listings.roomType,
          monthlyRent: listings.monthlyRent,
          areaSqm: listings.areaSqm,
          street: listings.street,
          ward: listings.ward,
          legacyArea: listings.legacyArea,
          isVerified: listings.isVerified,
          coverImageKey: listingImages.storageKey,
        })
        .from(listings)
        .leftJoin(listingImages, and(eq(listingImages.listingId, listings.id), eq(listingImages.position, 0)))
        .where(isPublished)
        .orderBy(desc(listings.createdAt), desc(listings.id))
        .limit(limit);
    },
  };
}
