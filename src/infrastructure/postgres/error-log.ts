import { desc, eq, lt, sql } from "drizzle-orm";
import type { ErrorLog } from "../../core/ops/ports";
import type { Database } from "./client";
import { errorGroups } from "./schema";

export function createErrorLog(db: Database): ErrorLog {
  return {
    async add(key, report) {
      const [row] = await db
        .insert(errorGroups)
        .values({ key, ...report })
        .onConflictDoUpdate({ target: errorGroups.key, set: { total: sql`${errorGroups.total} + 1`, lastAt: sql`now()`, message: report.message } })
        .returning({ total: errorGroups.total });
      // Chỉ dọn khi có lỗi mới, để lỗi lặp lại liên tục không tốn thêm truy vấn.
      if (row?.total === 1) await db.delete(errorGroups).where(lt(errorGroups.lastAt, sql`now() - interval '30 days'`));
    },
    async list(limit) {
      const [items, total] = await Promise.all([
        db.select().from(errorGroups).orderBy(desc(errorGroups.lastAt), errorGroups.key).limit(limit),
        db.$count(errorGroups),
      ]);
      return { items, total };
    },
    async remove(key) {
      return (await db.delete(errorGroups).where(eq(errorGroups.key, key)).returning({ key: errorGroups.key })).length > 0;
    },
  };
}
