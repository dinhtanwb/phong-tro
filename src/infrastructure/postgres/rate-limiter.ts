import { eq, lt, sql } from "drizzle-orm";
import type { RateLimiter } from "@/core/accounts/ports";
import type { Database } from "./client";
import { rateLimits } from "./schema";

/** Đếm trong một câu lệnh duy nhất, nên các yêu cầu gửi cùng lúc vẫn được đếm đủ. */
export function createRateLimiter(db: Database): RateLimiter {
  return {
    async take(key, { max, minutes }) {
      const { attempts, lastAt } = rateLimits;
      const expired = sql`${lastAt} < now() - make_interval(mins => ${minutes}::int)`;
      const [row] = await db
        .insert(rateLimits)
        .values({ key })
        .onConflictDoUpdate({
          target: rateLimits.key,
          set: {
            attempts: sql`case when ${expired} then 1 else least(${attempts} + 1, ${max + 1}::int) end`,
            // Đang bị khóa mà thử tiếp thì không bị kéo dài thêm.
            lastAt: sql`case when ${expired} or ${attempts} < ${max}::int then now() else ${lastAt} end`,
          },
        })
        .returning();
      // Dọn các dòng cũ khi có khóa mới, để bảng không phình mãi.
      if (row!.attempts === 1) await db.delete(rateLimits).where(lt(lastAt, sql`now() - interval '1 day'`));
      return row!.attempts > max ? new Date(row!.lastAt.getTime() + minutes * 60_000) : null;
    },

    async clear(key) {
      await db.delete(rateLimits).where(eq(rateLimits.key, key));
    },
  };
}
