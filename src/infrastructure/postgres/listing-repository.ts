import { and, asc, count, desc, eq, gte, inArray, lte, ne, sql, type SQL } from "drizzle-orm";
import type { ListingFilters, ListingSort } from "../../core/listings/listing-filters";
import type { ListingRepository } from "../../core/listings/ports";
import type { Database } from "./client";
import { amenities, listingAmenities, listingFees, listingImages, listings, profiles } from "./schema";

const isPublished = eq(listings.status, "published");
// PostgreSQL báo lỗi khi so sánh cột uuid với chuỗi sai định dạng.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const searchText = sql`concat_ws(' ', ${listings.title}, ${listings.street}, ${listings.ward}, ${listings.legacyArea})`;
// Người dùng gõ % hoặc _ thì tìm đúng ký tự đó.
const escapeLike = (word: string) => word.replace(/[\\%_]/g, "\\$&");

const orderFor: Record<ListingSort, SQL[]> = {
  gia_giam: [desc(listings.monthlyRent)],
  gia_tang: [asc(listings.monthlyRent)],
  moi_nhat: [],
};

const baseColumns = {
  id: listings.id,
  title: listings.title,
  roomType: listings.roomType,
  monthlyRent: listings.monthlyRent,
  areaSqm: listings.areaSqm,
  bedrooms: listings.bedrooms,
  street: listings.street,
  ward: listings.ward,
  legacyArea: listings.legacyArea,
  isVerified: listings.isVerified,
  createdAt: listings.createdAt,
};

export function createPostgresListingRepository(db: Database): ListingRepository {
  const matches = (f: ListingFilters) =>
    and(
      isPublished,
      ...(f.keyword?.split(" ") ?? []).map((word) => sql`${searchText} ilike ${`%${escapeLike(word)}%`}`),
      f.area === undefined ? undefined : eq(listings.ward, f.area),
      f.minRent === undefined ? undefined : gte(listings.monthlyRent, f.minRent),
      f.maxRent === undefined ? undefined : lte(listings.monthlyRent, f.maxRent),
      f.minSize === undefined ? undefined : gte(listings.areaSqm, f.minSize),
      f.maxSize === undefined ? undefined : lte(listings.areaSqm, f.maxSize),
      f.bedrooms.length ? inArray(listings.bedrooms, f.bedrooms) : undefined,
      f.roomTypes.length ? inArray(listings.roomType, f.roomTypes) : undefined,
      f.kitchens.length
        ? inArray(
            listings.id,
            db
              .select({ id: listingAmenities.listingId })
              .from(listingAmenities)
              .where(inArray(listingAmenities.amenityCode, f.kitchens)),
          )
        : undefined,
      // Có đủ mọi tiện ích: số dòng khớp phải bằng số tiện ích đã chọn.
      f.amenities.length
        ? inArray(
            listings.id,
            db
              .select({ id: listingAmenities.listingId })
              .from(listingAmenities)
              .where(inArray(listingAmenities.amenityCode, f.amenities))
              .groupBy(listingAmenities.listingId)
              .having(sql`count(*) = ${f.amenities.length}`),
          )
        : undefined,
    );

  const selectSummaries = () =>
    db
      .select({ ...baseColumns, coverImageKey: listingImages.storageKey })
      .from(listings)
      .leftJoin(listingImages, and(eq(listingImages.listingId, listings.id), eq(listingImages.position, 0)));

  return {
    async countPublished(filters) {
      const [row] = await db.select({ value: count() }).from(listings).where(matches(filters));
      return row?.value ?? 0;
    },

    findPublished({ filters, limit, offset }) {
      return selectSummaries()
        .where(matches(filters))
        .orderBy(...orderFor[filters.sort], desc(listings.createdAt), desc(listings.id))
        .limit(limit)
        .offset(offset);
    },

    async findPublishedByIds(ids) {
      const valid = ids.filter((id) => UUID.test(id));
      return valid.length ? selectSummaries().where(and(isPublished, inArray(listings.id, valid))) : [];
    },

    findSimilar({ id, ward, roomType, monthlyRent, minRent, maxRent, limit }) {
      return selectSummaries()
        .where(and(isPublished, ne(listings.id, id), gte(listings.monthlyRent, minRent), lte(listings.monthlyRent, maxRent)))
        .orderBy(
          desc(eq(listings.ward, ward)),
          desc(eq(listings.roomType, roomType)),
          sql`abs(${listings.monthlyRent} - ${monthlyRent}::integer)`,
          desc(listings.id),
        )
        .limit(limit);
    },

    countPublishedByWard() {
      return db
        .select({ ward: listings.ward, total: count() })
        .from(listings)
        .where(isPublished)
        .groupBy(listings.ward);
    },

    findAmenities() {
      return db.select({ code: amenities.code, name: amenities.name }).from(amenities);
    },

    async findPublishedById(id) {
      if (!UUID.test(id)) return null;
      const [[listing], images, amenityRows, fees] = await Promise.all([
        db
          .select({
            ...baseColumns,
            description: listings.description,
            houseRules: listings.houseRules,
            deposit: listings.deposit,
            maxOccupants: listings.maxOccupants,
            updatedAt: listings.updatedAt,
            isSample: listings.isSample,
            landlordName: profiles.fullName,
            landlordPhone: profiles.phone,
          })
          .from(listings)
          .innerJoin(profiles, eq(profiles.id, listings.ownerId))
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
        db
          .select({ type: listingFees.type, unit: listingFees.unit, amount: listingFees.amount })
          .from(listingFees)
          .where(eq(listingFees.listingId, id))
          .orderBy(asc(listingFees.type)),
      ]);
      if (!listing) return null;
      return { ...listing, fees, imageKeys: images.map((i) => i.key), amenities: amenityRows.map((a) => a.name) };
    },
  };
}
