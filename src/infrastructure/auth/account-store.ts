import { hashPassword, verifyPassword } from "better-auth/crypto";
import { and, eq, ne } from "drizzle-orm";
import type { AccountStore } from "@/core/accounts/ports";
import type { Database } from "@/infrastructure/postgres/client";
import { accounts, profiles, sessions } from "@/infrastructure/postgres/schema";

/** Các thao tác trên tài khoản đã có. Câu lệnh nào cũng giới hạn theo id của chủ tài khoản. */
export function createAccountStore(db: Database): AccountStore {
  const passwordOf = (userId: string) => and(eq(accounts.userId, userId), eq(accounts.providerId, "credential"));

  /** Trả về mật khẩu đã băm nếu nhập đúng, để câu lệnh sau chắc rằng mật khẩu chưa bị đổi ở nơi khác. */
  async function verify(userId: string, password: string): Promise<string | null> {
    const [account] = await db.select({ hash: accounts.password }).from(accounts).where(passwordOf(userId));
    return account?.hash && (await verifyPassword({ hash: account.hash, password })) ? account.hash : null;
  }

  return {
    async updateProfile(userId, { fullName, phone }) {
      await db.update(profiles).set({ fullName, phone }).where(eq(profiles.id, userId));
    },

    async changePassword(userId, { current, next, sessionToken }) {
      const oldHash = await verify(userId, current);
      if (!oldHash) return false;
      const password = await hashPassword(next);
      return db.transaction(async (tx) => {
        const changed = await tx.update(accounts).set({ password }).where(and(passwordOf(userId), eq(accounts.password, oldHash))).returning();
        if (changed.length === 0) return false;
        await tx.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.token, sessionToken)));
        return true;
      });
    },
  };
}
