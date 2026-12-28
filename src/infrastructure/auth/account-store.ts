import { createHash, randomBytes } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { and, eq, gt, like, lt, ne, or } from "drizzle-orm";
import type { AccountStore, CodePurpose } from "@/core/accounts/ports";
import type { Database } from "@/infrastructure/postgres/client";
import { accounts, profiles, sessions, verifications } from "@/infrastructure/postgres/schema";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Chỉ lưu bản băm của mã, nên người đọc được cơ sở dữ liệu cũng không dùng được. */
const codeId = (purpose: CodePurpose, code: string) => `${purpose}:${createHash("sha256").update(code).digest("hex")}`;

/** Các thao tác trên tài khoản đã có. Câu lệnh nào cũng giới hạn theo id của chủ tài khoản. */
export function createAccountStore(db: Database): AccountStore {
  const passwordOf = (userId: string) => and(eq(accounts.userId, userId), eq(accounts.providerId, "credential"));

  /** Trả về mật khẩu đã băm nếu nhập đúng, để câu lệnh sau chắc rằng mật khẩu chưa bị đổi ở nơi khác. */
  async function verify(userId: string, password: string): Promise<string | null> {
    const [account] = await db.select({ hash: accounts.password }).from(accounts).where(passwordOf(userId));
    return account?.hash && (await verifyPassword({ hash: account.hash, password })) ? account.hash : null;
  }

  /** Xóa mã ngay khi dùng, nên hai yêu cầu cùng lúc chỉ một cái thành công. Trả về id chủ tài khoản. */
  async function consumeCode(tx: Transaction, purpose: CodePurpose, code: string): Promise<string | null> {
    const [row] = await tx
      .delete(verifications)
      .where(and(eq(verifications.identifier, codeId(purpose, code)), gt(verifications.expiresAt, new Date())))
      .returning();
    return row?.value ?? null;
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

    async createCode(purpose, email, minutes) {
      const [profile] = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.email, email));
      if (!profile) return null;
      const code = randomBytes(32).toString("base64url");
      await db.transaction(async (tx) => {
        const replaced = and(eq(verifications.value, profile.id), like(verifications.identifier, `${purpose}:%`));
        await tx.delete(verifications).where(or(replaced, lt(verifications.expiresAt, new Date())));
        await tx.insert(verifications).values({
          identifier: codeId(purpose, code), value: profile.id, expiresAt: new Date(Date.now() + minutes * 60_000),
        });
      });
      return code;
    },

    async verifyEmail(code) {
      return db.transaction(async (tx) => {
        const userId = await consumeCode(tx, "verify_email", code);
        if (!userId) return false;
        return (await tx.update(profiles).set({ emailVerified: true }).where(eq(profiles.id, userId)).returning()).length > 0;
      });
    },
  };
}
