import { and, count, desc, eq, isNotNull, isNull, ne } from "drizzle-orm";
import type { MemberStore } from "../../core/accounts/ports";
import type { Database } from "./client";
import { adminActions, listings, profiles, sessions } from "./schema";
import { matchesWords } from "./search-text";
import { isUuid } from "./uuid";

const isReal = eq(profiles.isSample, false);

export function createMemberStore(db: Database): MemberStore {
  return {
    async search({ text, role, id, onlyLocked, limit }) {
      if (id !== undefined && !isUuid(id)) return { items: [], total: 0 };
      const matches = and(
        isReal, role && eq(profiles.role, role), id === undefined ? undefined : eq(profiles.id, id), onlyLocked ? isNotNull(profiles.lockedAt) : undefined,
        matchesWords(text, [profiles.fullName, profiles.email, profiles.phone]),
      );
      const [items, total] = await Promise.all([
        db
          .select({
            id: profiles.id, fullName: profiles.fullName, email: profiles.email, emailVerified: profiles.emailVerified, phone: profiles.phone, role: profiles.role,
            createdAt: profiles.createdAt, listingCount: count(listings.id), lockedAt: profiles.lockedAt, lockReason: profiles.lockReason,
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

    async lock(adminId, id, reason) {
      if (!isUuid(id)) return false;
      return db.transaction(async (tx) => {
        const [row] = await tx
          .update(profiles)
          .set({ lockedAt: new Date(), lockReason: reason })
          .where(and(eq(profiles.id, id), isReal, ne(profiles.role, "admin"), isNull(profiles.lockedAt)))
          .returning({ memberName: profiles.fullName });
        if (!row) return false;
        await tx.delete(sessions).where(eq(sessions.userId, id));
        await tx.insert(adminActions).values({ adminId, action: "lock", memberId: id, memberName: row.memberName, note: reason });
        return true;
      });
    },

    async unlock(adminId, id) {
      if (!isUuid(id)) return false;
      return db.transaction(async (tx) => {
        const [row] = await tx
          .update(profiles)
          .set({ lockedAt: null, lockReason: null })
          .where(and(eq(profiles.id, id), isReal, isNotNull(profiles.lockedAt)))
          .returning({ memberName: profiles.fullName });
        if (!row) return false;
        await tx.insert(adminActions).values({ adminId, action: "unlock", memberId: id, memberName: row.memberName });
        return true;
      });
    },
  };
}
