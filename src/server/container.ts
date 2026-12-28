import "server-only";
import { createSchoolDirectory } from "@/infrastructure/areas/school-directory";
import { createStreetDirectory } from "@/infrastructure/areas/street-directory";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { createDatabase, type Database } from "@/infrastructure/postgres/client";
import { createPostgresListingRepository } from "@/infrastructure/postgres/listing-repository";
import { createImageUrls } from "@/infrastructure/storage/image-urls";

// Chỉ giữ kết nối khi Next.js nạp lại code lúc phát triển. Không giữ các adapter,
// nếu không server dev sẽ tiếp tục dùng bản adapter cũ sau khi sửa code.
const globalStore = globalThis as typeof globalThis & { __database?: Database };

function getDatabase(): Database {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Thiếu DATABASE_URL. Xem .env.example.");
  return (globalStore.__database ??= createDatabase(url).db);
}

/**
 * Nơi duy nhất nối core với nhà cung cấp cụ thể.
 * Muốn đổi vendor: viết adapter mới trong infrastructure rồi thay tại đây.
 */
function createContainer() {
  const schools = createSchoolDirectory();
  return {
    listings: createPostgresListingRepository(getDatabase(), schools),
    schools,
    streets: createStreetDirectory(),
    wards: createWardDirectory(),
    images: createImageUrls(process.env.IMAGE_BASE_URL),
  };
}

let container: ReturnType<typeof createContainer> | undefined;

export function getContainer() {
  return (container ??= createContainer());
}
