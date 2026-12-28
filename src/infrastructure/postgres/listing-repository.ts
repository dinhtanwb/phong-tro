import { and, asc, count, desc, eq, gte, inArray, lte, ne, sql, type SQL } from "drizzle-orm";
import type { Point } from "../../core/geo";
import type { ListingFilters, ListingSort } from "../../core/listings/listing-filters";
import type { ListingRepository, SchoolDirectory } from "../../core/listings/ports";
import { searchWords, stripAccents } from "../../core/text";
import type { Database } from "./client";
import { amenities, listingAmenities, listingFees, listingImages, listings, profiles } from "./schema";

const isPublished = eq(listings.status, "published");
// PostgreSQL báo lỗi khi so sánh cột uuid với chuỗi sai định dạng.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Bỏ dấu bằng hàm có sẵn của PostgreSQL, không cần extension riêng của nhà cung cấp.
const VIETNAMESE = "àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ";
const accented = VIETNAMESE + VIETNAMESE.toUpperCase();
// Kết quả dạng " can ho tp thu duc ", mỗi từ có dấu cách hai bên để khớp nguyên từ.
const searchText = sql`' ' || regexp_replace(lower(translate(
  normalize(concat_ws(' ', ${listings.title}, ${listings.street}, ${listings.ward}, ${listings.legacyArea})),
  ${accented}, ${stripAccents(accented)}
)), '[^a-z0-9]+', ' ', 'g') || ' '`;

/** Phải có mọi từ. Từ cuối chỉ cần khớp phần đầu, vì người dùng có thể đang gõ dở. */
function matchesKeyword(keyword: string): SQL {
  const words = searchWords(keyword);
  if (words.length === 0) return sql`false`;
  const patterns = words.map((word, i) => (i === words.length - 1 ? `% ${word}%` : `% ${word} %`));
  return sql`(${sql.join(patterns.map((pattern) => sql`${searchText} like ${pattern}`), sql` and `)})`;
}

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

export function createPostgresListingRepository(db: Database, schools: SchoolDirectory): ListingRepository {
  const schoolOf = (filters: ListingFilters) => (filters.school === undefined ? null : schools.find(filters.school));
  const isNear = (school: Point | null, radiusKm: number) => (school ? lte(distanceTo(school), radiusKm) : sql`false`);

  const matches = (f: ListingFilters) =>
    and(
      isPublished,
      f.keyword === undefined ? undefined : matchesKeyword(f.keyword),
      f.area === undefined ? undefined : eq(listings.ward, f.area),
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
