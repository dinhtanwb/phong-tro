import { sql } from "drizzle-orm";
import journal from "../../../db/migrations/meta/_journal.json";
import type { Database } from "./client";

export const pingDatabase = async (db: Database) => { await db.execute(sql`select 1`); };

/** Báo lỗi nếu code đang chạy cần một migration mà cơ sở dữ liệu chưa có. */
export async function checkMigrations(db: Database, entries: readonly { when: number; tag: string }[] = journal.entries) {
  const [row] = await db.execute<{ last: string | null }>(sql`select max(created_at)::text as last from drizzle.__drizzle_migrations`);
  const missing = entries.filter(({ when }) => when > Number(row?.last ?? 0));
  if (missing.length > 0) throw new Error(`Thiếu ${missing.length} migration, từ ${missing[0]!.tag.slice(0, 4)}. Chạy npm run db:migrate`);
}
