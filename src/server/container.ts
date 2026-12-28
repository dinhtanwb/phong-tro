import "server-only";
import { createDatabase } from "@/infrastructure/postgres/client";
import { createPostgresListingRepository } from "@/infrastructure/postgres/listing-repository";
import { createImageUrls } from "@/infrastructure/storage/image-urls";

/**
 * Nơi duy nhất nối core với nhà cung cấp cụ thể.
 * Muốn đổi vendor: viết adapter mới trong infrastructure rồi thay tại đây.
 */
function createContainer() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Thiếu DATABASE_URL. Xem .env.example.");
  const { db } = createDatabase(url);
  return {
    listings: createPostgresListingRepository(db),
    images: createImageUrls(process.env.IMAGE_BASE_URL),
  };
}

type Container = ReturnType<typeof createContainer>;
// Giữ một kết nối khi Next.js nạp lại code lúc phát triển.
const globalStore = globalThis as typeof globalThis & { __container?: Container };

export function getContainer(): Container {
  return (globalStore.__container ??= createContainer());
}
