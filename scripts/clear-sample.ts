import { createDatabase } from "../src/infrastructure/postgres/client";
import { clearSampleData } from "../src/infrastructure/postgres/sample-data";
import { migrationUrl } from "./env";

const { db, close } = createDatabase(migrationUrl(), { max: 1 });
try {
  await db.transaction((tx) => clearSampleData(tx));
  console.log("Đã xóa dữ liệu mẫu. Dữ liệu thật được giữ nguyên.");
} finally {
  await close();
}
