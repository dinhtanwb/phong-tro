import { createDatabase } from "../src/infrastructure/postgres/client";
import { seedSampleData } from "../src/infrastructure/postgres/sample-data";
import { migrationUrl } from "./env";

const { db, close } = createDatabase(migrationUrl(), { max: 1 });
try {
  const result = await seedSampleData(db);
  console.log(`Đã thêm ${result.listings} phòng mẫu của ${result.landlords} chủ trọ.`);
} finally {
  await close();
}
