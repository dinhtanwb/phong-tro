import { eq } from "drizzle-orm";
import type { AccountStore } from "@/core/accounts/ports";
import type { Database } from "@/infrastructure/postgres/client";
import { profiles } from "@/infrastructure/postgres/schema";

/** Các thao tác trên tài khoản đã có. Câu lệnh nào cũng giới hạn theo id của chủ tài khoản. */
export function createAccountStore(db: Database): AccountStore {
  return {
    async updateProfile(userId, { fullName, phone }) {
      await db.update(profiles).set({ fullName, phone }).where(eq(profiles.id, userId));
    },
  };
}
