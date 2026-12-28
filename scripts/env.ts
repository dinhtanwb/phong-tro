import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export function migrationUrl(): string {
  const url = process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("Thiếu DATABASE_MIGRATION_URL. Chép .env.example thành .env.local rồi điền giá trị.");
  return url;
}
