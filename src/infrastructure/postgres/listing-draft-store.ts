import { and, desc, eq, inArray, sql, type SQLWrapper } from "drizzle-orm";
import { cleanDraft } from "../../core/listings/draft";
import type { ListingDraftStore } from "../../core/listings/ports";
import type { Database } from "./client";
import { insertListingParts } from "./listing-parts";
import { listingDrafts, listings } from "./schema";
import { isUuid } from "./uuid";

/** Câu lệnh nào cũng kèm điều kiện chủ sở hữu. */
export function createListingDraftStore(db: Database): ListingDraftStore {
  const owned = (ownerId: string, id: string) => and(eq(listingDrafts.id, id), eq(listingDrafts.ownerId, ownerId));
  return {
    count: (ownerId) => db.$count(listingDrafts, eq(listingDrafts.ownerId, ownerId)),

    async create(ownerId, values) {
      const [row] = await db.insert(listingDrafts).values({ ownerId, values }).returning({ id: listingDrafts.id });
      return row!.id;
    },

    async update(ownerId, id, values) {
      if (!isUuid(id)) return false;
      return (await db.update(listingDrafts).set({ values }).where(owned(ownerId, id)).returning({ id: listingDrafts.id })).length > 0;
    },

    async find(ownerId, id) {
      if (!isUuid(id)) return null;
      const [row] = await db.select({ values: listingDrafts.values }).from(listingDrafts).where(owned(ownerId, id));
      return row ? cleanDraft(row.values) : null;
    },

    async list(ownerId) {
      const rows = await db.select().from(listingDrafts).where(eq(listingDrafts.ownerId, ownerId)).orderBy(desc(listingDrafts.updatedAt));
      return rows.map(({ id, values, updatedAt }) => ({ id, title: cleanDraft(values).title, updatedAt }));
    },

    async remove(ownerId, id) {
      if (isUuid(id)) await db.delete(listingDrafts).where(owned(ownerId, id));
    },

    async hasSame(ownerId, { title, description, houseNumber, street, ward }) {
      const same = (column: SQLWrapper, value: string) => sql`lower(${column}) = lower(${value})`;
      return (await db.$count(listings, and(
        eq(listings.ownerId, ownerId), inArray(listings.status, ["pending", "published", "blocked"]), eq(listings.ward, ward),
        same(listings.street, street), same(listings.houseNumber, houseNumber), same(listings.title, title), same(listings.description, description),
      ))) > 0;
    },

    async submit(ownerId, id, toListing) {
      if (!isUuid(id)) return null;
      return db.transaction(async (tx) => {
        // Khóa dòng nháp: yêu cầu gửi thứ hai phải chờ, rồi thấy nháp không còn.
        const [draft] = await tx.select({ values: listingDrafts.values }).from(listingDrafts).where(owned(ownerId, id)).for("update");
        const listing = draft && toListing(cleanDraft(draft.values));
        if (!listing) return null;
        const { fees, imageKeys, amenityCodes, ...columns } = listing;
        const [row] = await tx.insert(listings).values({ ...columns, ownerId, status: "pending" }).returning({ id: listings.id });
        const listingId = row!.id;
        await insertListingParts(tx, listingId, { fees, imageKeys, amenityCodes });
        await tx.delete(listingDrafts).where(owned(ownerId, id));
        return listingId;
      });
    },
  };
}
