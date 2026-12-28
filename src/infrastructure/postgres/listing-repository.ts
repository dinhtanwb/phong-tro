import { and, asc, count, desc, eq } from "drizzle-orm";
import type { ListingRepository } from "../../core/listings/ports";
import type { Database } from "./client";
import { amenities, listingAmenities, listingImages, listings } from "./schema";

const isPublished = eq(listings.status, "published");
// PostgreSQL báo lỗi khi so sánh cột uuid với chuỗi sai định dạng.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const baseColumns = {
  id: listings.id,
  title: listings.title,
  roomType: listings.roomType,
  monthlyRent: listings.monthlyRent,
  areaSqm: listings.areaSqm,
  street: listings.street,
  ward: listings.ward,
  legacyArea: listings.legacyArea,
  isVerified: listings.isVerified,
};

export function createPostgresListingRepository(db: Database): ListingRepository {
  return {
    async countPublished() {
      const [row] = await db.select({ value: count() }).from(listings).where(isPublished);
      return row?.value ?? 0;
    },

    findPublished({ limit, offset }) {
      return db
        .select({ ...baseColumns, coverImageKey: listingImages.storageKey })
        .from(listings)
        .leftJoin(listingImages, and(eq(listingImages.listingId, listings.id), eq(listingImages.position, 0)))
        .where(isPublished)
        .orderBy(desc(listings.createdAt), desc(listings.id))
        .limit(limit)
        .offset(offset);
    },

    async findPublishedById(id) {
      if (!UUID.test(id)) return null;
      const [[listing], images, amenityRows] = await Promise.all([
        db
          .select({
            ...baseColumns,
            description: listings.description,
            houseRules: listings.houseRules,
            deposit: listings.deposit,
            maxOccupants: listings.maxOccupants,
            updatedAt: listings.updatedAt,
          })
          .from(listings)
          .where(and(eq(listings.id, id), isPublished)),
        db
          .select({ key: listingImages.storageKey })
          .from(listingImages)
          .where(eq(listingImages.listingId, id))
          .orderBy(asc(listingImages.position)),
        db
          .select({ name: amenities.name })
          .from(listingAmenities)
          .innerJoin(amenities, eq(amenities.code, listingAmenities.amenityCode))
          .where(eq(listingAmenities.listingId, id))
          .orderBy(asc(amenities.name)),
      ]);
      if (!listing) return null;
      return { ...listing, imageKeys: images.map((i) => i.key), amenities: amenityRows.map((a) => a.name) };
    },
  };
}
