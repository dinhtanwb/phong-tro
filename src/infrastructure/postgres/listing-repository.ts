import { and, asc, count, desc, eq, gte, inArray, isNotNull, lte, ne, sql, type SQL } from "drizzle-orm";
import type { Point } from "../../core/geo";
import type { ListingFilters, ListingSort } from "../../core/listings/listing-filters";
import type { ListingRepository, SchoolDirectory } from "../../core/listings/ports";
import type { ListingDetail } from "../../core/listings/types";
import type { Database } from "./client";
import { amenities, listingAmenities, listingFees, listingImages, listings, profiles } from "./schema";
import { isUuid } from "./uuid";
import { isVisible } from "./visible-listing";

/** Khoảng cách đường chim bay (công thức haversine), tính bằng km. */
const distanceTo = ({ latitude, longitude }: Point) => sql<number>`(
  12742 * asin(sqrt(least(1,
    power(sin(radians(${latitude}::double precision - ${listings.latitude}) / 2), 2)
    + cos(radians(${listings.latitude})) * cos(radians(${latitude}::double precision))
      * power(sin(radians(${longitude}::double precision - ${listings.longitude}) / 2), 2)
  )))
)`;

function orderFor(sort: ListingSort, school: Point | null): SQL[] {
  switch (sort) {
    case "gia_giam": return [desc(listings.monthlyRent)];
    case "gia_tang": return [asc(listings.monthlyRent)];
    case "moi_nhat": return [];
    case "gan_truong": return school ? [asc(distanceTo(school))] : [];
  }
}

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
  latitude: listings.latitude,
  longitude: listings.longitude,
  isVerified: listings.isVerified,
  createdAt: listings.createdAt,
};

/** Đủ nội dung một tin. `condition` quyết định ai được xem tin nào. */
export async function findDetail(db: Pick<Database, "select">, id: string, condition: SQL): Promise<ListingDetail | null> {
  if (!isUuid(id)) return null;
  const [[listing], images, amenityRows, fees] = await Promise.all([
    db
      .select({
        ...baseColumns,
        description: listings.description,
        houseNumber: listings.houseNumber,
        houseRules: listings.houseRules,
        deposit: listings.deposit,
        maxOccupants: listings.maxOccupants,
        updatedAt: listings.updatedAt,
        isSample: listings.isSample,
        landlordName: profiles.fullName,
        landlordPhone: profiles.phone,
        landlordPhoneVerified: isNotNull(profiles.phoneVerifiedAt).mapWith(Boolean),
      })
      .from(listings)
      .innerJoin(profiles, eq(profiles.id, listings.ownerId))
      .where(and(eq(listings.id, id), condition)),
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
}

export function createPostgresListingRepository(db: Database, schools: SchoolDirectory): ListingRepository {
  const schoolOf = (filters: ListingFilters) => (filters.school === undefined ? null : schools.find(filters.school));
  const isNear = (school: Point | null, radiusKm: number) => (school ? lte(distanceTo(school), radiusKm) : sql`false`);

  const matches = (f: ListingFilters) =>
    and(
      isVisible,
      f.area === undefined ? undefined : eq(listings.ward, f.area),
      // Địa chỉ trong tin có thể có hoặc không có chữ "Đường".
      f.street === undefined ? undefined : inArray(listings.street, [f.street, `Đường ${f.street}`]),
      f.school === undefined ? undefined : isNear(schoolOf(f), f.radiusKm),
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

  const selectSummaries = (school: Point | null = null) =>
    db
      .select({
        ...baseColumns,
        coverImageKey: listingImages.storageKey,
        distanceKm: school ? distanceTo(school) : sql<number | null>`null`,
      })
      .from(listings)
      .leftJoin(listingImages, and(eq(listingImages.listingId, listings.id), eq(listingImages.position, 0)));

  return {
    async countPublished(filters) {
      const [row] = await db.select({ value: count() }).from(listings).where(matches(filters));
      return row?.value ?? 0;
    },

    findPublished({ filters, limit, offset }) {
      return selectSummaries(schoolOf(filters))
        .where(matches(filters))
        .orderBy(...orderFor(filters.sort, schoolOf(filters)), desc(listings.createdAt), desc(listings.id))
        .limit(limit)
        .offset(offset);
    },

    async findPublishedByIds(ids) {
      const valid = ids.filter(isUuid);
      return valid.length ? selectSummaries().where(and(isVisible, inArray(listings.id, valid))) : [];
    },

    async findBySameLandlord({ id, limit }) {
      if (!isUuid(id)) return [];
      const owner = db.select({ ownerId: listings.ownerId }).from(listings).where(eq(listings.id, id));
      return selectSummaries()
        .where(and(isVisible, ne(listings.id, id), inArray(listings.ownerId, owner)))
        .orderBy(desc(listings.createdAt), desc(listings.id))
        .limit(limit);
    },

    findSimilar({ id, ward, roomType, monthlyRent, minRent, maxRent, limit }) {
      return selectSummaries()
        .where(and(isVisible, ne(listings.id, id), gte(listings.monthlyRent, minRent), lte(listings.monthlyRent, maxRent)))
        .orderBy(
          desc(eq(listings.ward, ward)),
          desc(eq(listings.roomType, roomType)),
          sql`abs(${listings.monthlyRent} - ${monthlyRent}::integer)`,
          desc(listings.id),
        )
        .limit(limit);
    },

    countPublishedByStreet() {
      return db
        .select({ ward: listings.ward, street: listings.street, total: count() })
        .from(listings)
        .where(isVisible)
        .groupBy(listings.ward, listings.street);
    },

    findIndexable(limit) {
      return db
        .select({ id: listings.id, ward: listings.ward, latitude: listings.latitude, longitude: listings.longitude, updatedAt: listings.updatedAt })
        .from(listings)
        .where(and(isVisible, eq(listings.isSample, false)))
        .orderBy(desc(listings.updatedAt), desc(listings.id))
        .limit(limit);
    },

    findAmenities() {
      return db.select({ code: amenities.code, name: amenities.name }).from(amenities);
    },

    findPublishedById: (id) => findDetail(db, id, isVisible),
  };
}
