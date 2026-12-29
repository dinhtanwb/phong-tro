import { createHash, randomBytes } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { and, eq, gt, like, lt, ne, or, sql } from "drizzle-orm";
import type { AccountStore, CodePurpose } from "@/core/accounts/ports";
import type { Database } from "@/infrastructure/postgres/client";
import { cleanDraft } from "@/core/listings/draft";
import { isOwnImage } from "@/core/listings/images";
import { accounts, listingDrafts, listingImages, listings, profiles, sessions, verifications } from "@/infrastructure/postgres/schema";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Chỉ lưu bản băm của mã, nên người đọc được cơ sở dữ liệu cũng không dùng được. */
const codeId = (purpose: CodePurpose, code: string) => `${purpose}:${createHash("sha256").update(code).digest("hex")}`;

/** Các thao tác trên tài khoản đã có. Câu lệnh nào cũng giới hạn theo id của chủ tài khoản. */
export function createAccountStore(db: Database): AccountStore {
  const passwordOf = (userId: string) => and(eq(accounts.userId, userId), eq(accounts.providerId, "credential"));

  const codesOf = (userId: string, purpose: CodePurpose) => and(eq(verifications.value, userId), like(verifications.identifier, `${purpose}:%`));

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
      await db.update(profiles).set({
        fullName, phone, phoneVerifiedAt: sql`case when ${profiles.phone} = ${phone} then ${profiles.phoneVerifiedAt} end`,
      }).where(eq(profiles.id, userId));
    },

    async changePassword(userId, { current, next, sessionToken }) {
      const oldHash = await verify(userId, current);
      if (!oldHash) return false;
      const password = await hashPassword(next);
      return db.transaction(async (tx) => {
        const changed = await tx.update(accounts).set({ password }).where(and(passwordOf(userId), eq(accounts.password, oldHash))).returning();
        if (changed.length === 0) return false;
        await tx.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.token, sessionToken)));
        // Liên kết đặt lại mật khẩu đã gửi trước đó cũng phải hết hiệu lực.
        await tx.delete(verifications).where(codesOf(userId, "reset_password"));
        return true;
      });
    },

    async createCode(purpose, email, minutes) {
      const [profile] = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.email, email));
      if (!profile) return null;
      const code = randomBytes(32).toString("base64url");
      await db.transaction(async (tx) => {
        await tx.delete(verifications).where(or(codesOf(profile.id, purpose), lt(verifications.expiresAt, new Date())));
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

    async resetPassword(code, newPassword) {
      return db.transaction(async (tx) => {
        const userId = await consumeCode(tx, "reset_password", code);
        if (!userId) return null;
        // Mã gửi qua email, nên dùng được mã cũng là đã xác nhận email.
        const [profile] = await tx.update(profiles).set({ emailVerified: true }).where(eq(profiles.id, userId)).returning();
        if (!profile) return null;
        await tx.update(accounts).set({ password: await hashPassword(newPassword) }).where(passwordOf(userId));
        await tx.delete(sessions).where(eq(sessions.userId, userId));
        return profile.email;
      });
    },

    async imageKeysOf(userId) {
      const [drafts, images] = await Promise.all([
        db.select({ values: listingDrafts.values }).from(listingDrafts).where(eq(listingDrafts.ownerId, userId)),
        db.select({ key: listingImages.storageKey }).from(listingImages).innerJoin(listings, eq(listings.id, listingImages.listingId)).where(eq(listings.ownerId, userId)),
      ]);
      const keys = [...drafts.flatMap(({ values }) => cleanDraft(values).images), ...images.map(({ key }) => key)];
      return [...new Set(keys)].filter((key) => isOwnImage(userId, key));
    },

    async deleteAccount(userId, password) {
      if (!(await verify(userId, password))) return false;
      return db.transaction(async (tx) => {
        await tx.delete(verifications).where(eq(verifications.value, userId));
        // Tin, tin đã lưu, phiên và mật khẩu bị xóa theo nhờ khóa ngoại. Báo cáo đã gửi được giữ lại nhưng không còn tên người gửi.
        return (await tx.delete(profiles).where(eq(profiles.id, userId)).returning()).length > 0;
      });
    },
  };
}
