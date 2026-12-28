import { and, asc, eq } from "drizzle-orm";
import type { ReviewStore } from "../../core/listings/ports";
import type { Database } from "./client";
import { findDetail } from "./listing-repository";
import { listingImages, listings, profiles } from "./schema";

const isWaiting = and(eq(listings.status, "pending"), eq(listings.isSample, false))!;

export function createReviewStore(db: Database): ReviewStore {
  return {
    listPending: () =>
      db
        .select({
          id: listings.id, title: listings.title, monthlyRent: listings.monthlyRent, street: listings.street, ward: listings.ward,
          createdAt: listings.createdAt, coverImageKey: listingImages.storageKey, landlordName: profiles.fullName,
        })
        .from(listings)
        .innerJoin(profiles, eq(profiles.id, listings.ownerId))
        .leftJoin(listingImages, and(eq(listingImages.listingId, listings.id), eq(listingImages.position, 0)))
        .where(isWaiting)
        .orderBy(asc(listings.createdAt), asc(listings.id)),

    findPending: (id) => findDetail(db, id, isWaiting),
  };
}
