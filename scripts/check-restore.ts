import { createSchoolDirectory } from "../src/infrastructure/areas/school-directory";
import { createDatabase } from "../src/infrastructure/postgres/client";
import { checkRestoredCopy } from "../src/infrastructure/postgres/restored-copy";

// Không đọc .env.local, để không bao giờ kiểm tra nhầm cơ sở dữ liệu thật.
const url = process.env.RESTORE_DATABASE_URL;
if (!url) throw new Error("Thiếu RESTORE_DATABASE_URL.");
const { db, close } = createDatabase(url, { max: 1 });
try {
  const totals = await checkRestoredCopy(db, createSchoolDirectory());
  console.log(`Bản sao lưu dùng được: ${Object.entries(totals).map(([name, total]) => `${name} ${total}`).join(", ")}.`);
} finally {
  await close();
}
