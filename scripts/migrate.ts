import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDatabase } from "../src/infrastructure/postgres/client";
import { migrationUrl } from "./env";

const { db, close } = createDatabase(migrationUrl(), { max: 1 });
try {
  await migrate(db, { migrationsFolder: "db/migrations" });
  console.log("Đã cập nhật cấu trúc cơ sở dữ liệu.");
} finally {
  await close();
}
