import { and, eq, sql } from "drizzle-orm";
import { listings, profiles } from "./schema";

/** Tin người thuê thấy được: đang hiển thị và chủ trọ không bị khóa. Mọi truy vấn cho người thuê phải dùng điều kiện này. */
export const isVisible = and(
  eq(listings.status, "published"),
  sql`not exists (select 1 from ${profiles} where ${profiles.id} = ${listings.ownerId} and ${profiles.lockedAt} is not null)`,
)!;
