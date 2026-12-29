import { and, count, desc, eq } from "drizzle-orm";
import type { MemberStore } from "../../core/accounts/ports";
import type { Database } from "./client";
import { listings, profiles } from "./schema";
import { matchesWords } from "./search-text";
import { isUuid } from "./uuid";

const isReal = eq(profiles.isSample, false);

export function createMemberStore(db: Database): MemberStore {
  return {
    async search({ text, role, id, limit }) {
      if (id !== undefined && !isUuid(id)) return { items: [], total: 0 };
      const matches = and(
        isReal, role && eq(profiles.role, role), id === undefined ? undefined : eq(profiles.id, id),
        matchesWords(text, [profiles.fullName, profiles.email, profiles.phone]),
      );
      const [items, total] = await Promise.all([
        db
          .select({
            id: profiles.id, fullName: profiles.fullName, email: profiles.email, emailVerified: profiles.emailVerified, phone: profiles.phone, role: profiles.role,
            createdAt: profiles.createdAt, listingCount: count(listings.id),
          })
          .from(profiles)
          .leftJoin(listings, eq(listings.ownerId, profiles.id))
          .where(matches)
          .groupBy(profiles.id)
          .orderBy(desc(profiles.createdAt), desc(profiles.id))
          .limit(limit),
        db.$count(profiles, matches),
      ]);
      return { items, total };
    },
  };
}
