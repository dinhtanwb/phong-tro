import { and, eq, ne } from "drizzle-orm";
import { createDatabase } from "../src/infrastructure/postgres/client";
import { profiles } from "../src/infrastructure/postgres/schema";
import { migrationUrl } from "./env";

// Trang web không bao giờ cho tự chọn vai trò admin, nên chỉ cấp được bằng lệnh này.
// Admin vẫn đăng tin được như chủ trọ. Chỉ nhận tài khoản đã xác nhận email.
const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error("Cách dùng: npm run admin:grant -- ten@example.com");

const { db, close } = createDatabase(migrationUrl(), { max: 1 });
try {
  const rows = await db
    .update(profiles)
    .set({ role: "admin" })
    .where(and(eq(profiles.email, email), ne(profiles.role, "admin"), eq(profiles.emailVerified, true)))
    .returning({ id: profiles.id });
  if (rows.length === 0) throw new Error("Không đổi gì: cần một tài khoản đã xác nhận email và chưa phải admin.");
  console.log("Đã cấp quyền admin.");
} finally {
  await close();
}
