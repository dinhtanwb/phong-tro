import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createDatabase } from "@/infrastructure/postgres/client";
import { createPostgresListingRepository } from "@/infrastructure/postgres/listing-repository";
import { clearSampleData, seedSampleData } from "@/infrastructure/postgres/sample-data";
import { listings, profiles } from "@/infrastructure/postgres/schema";

// Chỉ trỏ vào cơ sở dữ liệu dùng riêng cho test.
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("trên PostgreSQL thường", () => {
  const { db, close } = createDatabase(url ?? "postgresql://localhost/unused");
  const repository = createPostgresListingRepository(db);

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "db/migrations" });
    await seedSampleData(db);
  });
  afterAll(close);

  test("seed lại không tạo bản trùng", async () => {
    await seedSampleData(db);
    expect(await db.$count(listings, eq(listings.isSample, true))).toBe(60);
  });

  test("chỉ hiện tin đang hiển thị, mới nhất trước", async () => {
    const rows = await repository.findPublished({ limit: 100, offset: 0 });
    const statuses = await db.select({ id: listings.id, status: listings.status, createdAt: listings.createdAt }).from(listings);
    const byId = new Map(statuses.map((s) => [s.id, s]));
    expect(rows.length).toBe(await repository.countPublished());
    expect(rows.length).toBeLessThan(60);
    expect(rows.every((r) => byId.get(r.id)?.status === "published" && r.coverImageKey)).toBe(true);
    const times = rows.map((r) => byId.get(r.id)!.createdAt.getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  test("các trang nối lại đủ mọi tin, không trùng", async () => {
    const all = await repository.findPublished({ limit: 100, offset: 0 });
    const pages = await Promise.all(
      [0, 12, 24, 36, 48].map((offset) => repository.findPublished({ limit: 12, offset })),
    );
    expect(pages.flat().map((r) => r.id)).toEqual(all.map((r) => r.id));
  });

  test("chi tiết có đủ ảnh theo thứ tự, tiện ích và nội quy", async () => {
    const [first] = await repository.findPublished({ limit: 1, offset: 0 });
    const detail = await repository.findPublishedById(first!.id);
    expect(detail?.imageKeys).toHaveLength(3);
    expect(detail?.imageKeys[0]).toBe(first!.coverImageKey);
    expect(detail?.amenities.length).toBeGreaterThan(0);
    expect(detail?.houseRules).not.toBe("");
  });

  test.each(["pending", "rejected", "rented", "hidden"] as const)("không xem được chi tiết tin %s", async (status) => {
    const [first] = await repository.findPublished({ limit: 1, offset: 0 });
    await db.update(listings).set({ status }).where(eq(listings.id, first!.id));
    expect(await repository.findPublishedById(first!.id)).toBeNull();
    await db.update(listings).set({ status: "published" }).where(eq(listings.id, first!.id));
  });

  test("id sai định dạng hoặc không tồn tại thì trả null", async () => {
    expect(await repository.findPublishedById("abc")).toBeNull();
    expect(await repository.findPublishedById("00000000-0000-0000-0000-000000000000")).toBeNull();
  });

  test("xóa dữ liệu mẫu không đụng dữ liệu thật", async () => {
    const [real] = await db.insert(profiles).values({ fullName: "Người dùng thật" }).returning();
    await db.transaction((tx) => clearSampleData(tx));
    expect(await db.$count(listings)).toBe(0);
    expect(await db.$count(profiles, eq(profiles.id, real!.id))).toBe(1);
    await db.delete(profiles).where(eq(profiles.id, real!.id));
  });
});
