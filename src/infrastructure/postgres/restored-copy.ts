import { NO_FILTERS } from "../../core/listings/listing-filters";
import type { SchoolDirectory } from "../../core/listings/ports";
import type { Database } from "./client";
import { checkMigrations } from "./database-health";
import { createPostgresListingRepository } from "./listing-repository";
import { accounts, amenities, listings, profiles } from "./schema";

/** Bản vừa khôi phục có dùng được không: đủ cấu trúc, các bảng chính có dữ liệu, và chính code của web đọc được tin từ đó. */
export async function checkRestoredCopy(db: Database, schools: SchoolDirectory) {
  await checkMigrations(db);
  const totals = {
    profiles: await db.$count(profiles), accounts: await db.$count(accounts), listings: await db.$count(listings), amenities: await db.$count(amenities),
  };
  const empty = Object.entries(totals).filter(([, total]) => total === 0).map(([name]) => name);
  if (empty.length > 0) throw new Error(`Bản sao lưu không có dữ liệu ở bảng: ${empty.join(", ")}`);
  const repository = createPostgresListingRepository(db, schools);
  const [first] = await repository.findPublished({ filters: NO_FILTERS, limit: 1, offset: 0 });
  if (first && !(await repository.findPublishedById(first.id))) throw new Error("Không mở được tin trong bản sao lưu.");
  return totals;
}
