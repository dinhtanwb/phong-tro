import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { distanceKm } from "@/core/geo";
import { FEE_TYPES } from "@/core/listings/fees";
import { NO_FILTERS, type ListingFilters, type ListingSort } from "@/core/listings/listing-filters";
import { KITCHEN_CODES } from "@/core/listings/types";
import { searchWords } from "@/core/text";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { createDatabase } from "@/infrastructure/postgres/client";
import { createPostgresListingRepository } from "@/infrastructure/postgres/listing-repository";
import { clearSampleData, seedSampleData } from "@/infrastructure/postgres/sample-data";
import { amenities, listingAmenities, listings, profiles } from "@/infrastructure/postgres/schema";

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
    await db.insert(amenities).values({ code: "kitchen", name: "Bếp" });
    await seedSampleData(db);
    expect(await db.$count(listings, eq(listings.isSample, true))).toBe(60);
    expect(await db.$count(amenities, eq(amenities.code, "kitchen"))).toBe(0);
  });

  test("chỉ hiện tin đang hiển thị, mặc định giá giảm dần, sắp xếp được theo giá tăng và mới nhất", async () => {
    const rows = await repository.findPublished({ filters: NO_FILTERS, limit: 100, offset: 0 });
    const statuses = await db.select({ id: listings.id, status: listings.status, createdAt: listings.createdAt }).from(listings);
    const byId = new Map(statuses.map((s) => [s.id, s]));
    expect(rows.length).toBe(await repository.countPublished(NO_FILTERS));
    expect(rows.length).toBeLessThan(60);
    expect(rows.every((r) => byId.get(r.id)?.status === "published" && r.coverImageKey)).toBe(true);
    const time = (id: string) => byId.get(id)!.createdAt.getTime();
    const newest = (a: { id: string }, b: { id: string }) => time(b.id) - time(a.id);
    const idsBy = async (sort: ListingSort) =>
      (await repository.findPublished({ filters: { ...NO_FILTERS, sort }, limit: 100, offset: 0 })).map((r) => r.id);
    const sorted = (compare: (a: (typeof rows)[number], b: (typeof rows)[number]) => number) => rows.toSorted(compare).map((r) => r.id);
    expect(rows.map((r) => r.id)).toEqual(sorted((a, b) => b.monthlyRent - a.monthlyRent || newest(a, b)));
    expect(await idsBy("gia_tang")).toEqual(sorted((a, b) => a.monthlyRent - b.monthlyRent || newest(a, b)));
    expect(await idsBy("moi_nhat")).toEqual(sorted(newest));
  });

  test("các trang nối lại đủ mọi tin, không trùng", async () => {
    const all = await repository.findPublished({ filters: NO_FILTERS, limit: 100, offset: 0 });
    const pages = await Promise.all(
      [0, 12, 24, 36, 48].map((offset) => repository.findPublished({ filters: NO_FILTERS, limit: 12, offset })),
    );
    expect(pages.flat().map((r) => r.id)).toEqual(all.map((r) => r.id));
  });

  describe("bộ lọc", () => {
    // So kết quả SQL với cách lọc đơn giản trên toàn bộ dữ liệu.
    const expectSame = async (partial: Partial<ListingFilters>, keep: (row: typeof listings.$inferSelect, codes: string[]) => boolean) => {
      const filters = { ...NO_FILTERS, ...partial };
      const [rows, links] = await Promise.all([db.select().from(listings), db.select().from(listingAmenities)]);
      const expected = rows
        .filter((r) => r.status === "published" && keep(r, links.filter((l) => l.listingId === r.id).map((l) => l.amenityCode)))
        .map((r) => r.id);
      const actual = await repository.findPublished({ filters, limit: 100, offset: 0 });
      expect(actual.map((r) => r.id).toSorted()).toEqual(expected.toSorted());
      expect(await repository.countPublished(filters)).toBe(expected.length);
      expect(expected.length).toBeGreaterThan(0);
      expect(expected.length).toBeLessThan(54);
    };

    const words = (r: typeof listings.$inferSelect) => searchWords(`${r.title} ${r.street} ${r.ward} ${r.legacyArea}`);
    test("từ khóa khớp mọi từ, ở tiêu đề hoặc địa chỉ", () =>
      expectSame({ keyword: "căn hộ Thủ Đức" }, (r) => ["can", "ho", "thu", "duc"].every((word) => words(r).includes(word))));
    test("từ cuối đang gõ dở vẫn khớp", () =>
      expectSame({ keyword: "căn hộ thủ đ" }, (r) => ["can", "ho", "thu"].every((w) => words(r).includes(w)) && words(r).some((w) => w.startsWith("d"))));
    test.each([
      ["ly thuong kiet", "Đường Lý Thường Kiệt"], ["LÝ THƯỜNG KIỆT", "Đường Lý Thường Kiệt"], ["dien bien phu", null], ["dinh chieu", "Đường Nguyễn Đình Chiểu"],
    ])("gõ %s ra đúng đường", async (keyword, street) => {
      const rows = await repository.findPublished({ filters: { ...NO_FILTERS, keyword }, limit: 100, offset: 0 });
      const all = await repository.findPublished({ filters: NO_FILTERS, limit: 100, offset: 0 });
      expect(rows.length).toBe(all.filter((r) => r.street === street).length);
      expect(rows.every((r) => r.street === street)).toBe(true);
    });
    test.each(["%", "_", "\\"])("ký tự đặc biệt %s không khớp mọi thứ", async (keyword) => {
      expect(await repository.countPublished({ ...NO_FILTERS, keyword })).toBe(0);
    });
    test("gần trường: khớp với cách tính trong core", async () => {
      const hcmut = (await repository.findUniversities()).find((u) => u.code === "hcmut")!;
      await expectSame({ university: "hcmut" }, (r) => distanceKm(r, hcmut) <= 3);
      await expectSame({ university: "hcmut", radiusKm: 5 }, (r) => distanceKm(r, hcmut) <= 5);
    });
    test("xếp gần trường trước", async () => {
      const [uit, all] = await Promise.all([
        repository.findUniversities().then((list) => list.find((u) => u.code === "uit")!), db.select().from(listings),
      ]);
      const rows = await repository.findPublished({ filters: { ...NO_FILTERS, university: "uit", sort: "gan_truong" }, limit: 100, offset: 0 });
      const distances = rows.map((r) => distanceKm(all.find((l) => l.id === r.id)!, uit));
      expect(distances.length).toBeGreaterThan(3);
      rows.forEach((r, i) => expect(r.distanceKm).toBeCloseTo(distances[i]!, 6));
      expect(distances).toEqual(distances.toSorted((a, b) => a - b));
    });
    test("mọi trường mẫu đều có khu vực", async () => {
      const wards = createWardDirectory();
      const missing = (await repository.findUniversities()).filter((u) => wards.wardOfUniversity(u.code) === null);
      expect(missing).toEqual([]);
    });
    test("trường không tồn tại thì không có phòng", async () => {
      expect(await repository.countPublished({ ...NO_FILTERS, university: "khong_co" })).toBe(0);
    });
    test("phường hiện hành", () => expectSame({ area: "Phường Linh Xuân" }, (r) => r.ward === "Phường Linh Xuân"));
    test("giá, tính cả hai đầu", async () => {
      const [first] = await repository.findPublished({ filters: NO_FILTERS, limit: 1, offset: 0 });
      const rent = first!.monthlyRent;
      await expectSame({ minRent: rent, maxRent: rent }, (r) => r.monthlyRent === rent);
    });
    test("diện tích", () => expectSame({ minSize: 15, maxSize: 20 }, (r) => r.areaSqm >= 15 && r.areaSqm <= 20));
    test.each([1, 2, 3])("%i phòng ngủ", (n) => expectSame({ bedrooms: [n] }, (r) => r.bedrooms === n));
    test("một trong các số phòng ngủ", () => expectSame({ bedrooms: [1, 3] }, (r) => r.bedrooms === 1 || r.bedrooms === 3));
    test("một trong các loại phòng", () =>
      expectSame({ roomTypes: ["dorm_bed", "mini_apartment"] }, (r) => r.roomType === "dorm_bed" || r.roomType === "mini_apartment"));
    test.each(KITCHEN_CODES)("kiểu bếp %s", (code) => expectSame({ kitchens: [code] }, (_, codes) => codes.includes(code)));
    test("một trong các kiểu bếp, kết hợp tiện ích", () =>
      expectSame(
        { kitchens: ["kitchen_shared", "kitchen_apart"], amenities: ["wifi"] },
        (_, codes) => (codes.includes("kitchen_shared") || codes.includes("kitchen_apart")) && codes.includes("wifi"),
      ));
    test("có đủ mọi tiện ích", () =>
      expectSame({ amenities: ["wifi", "parking"] }, (_, codes) => codes.includes("wifi") && codes.includes("parking")));
    test("kết hợp nhiều điều kiện", () =>
      expectSame(
        { maxRent: 5_000_000, minSize: 14, roomTypes: ["room"], amenities: ["wifi"] },
        (r, codes) => r.monthlyRent <= 5_000_000 && r.areaSqm >= 14 && r.roomType === "room" && codes.includes("wifi"),
      ));
    test("không khớp gì thì trả danh sách rỗng", async () => {
      const filters = { ...NO_FILTERS, area: "Quận 99", amenities: ["khong_co"] };
      expect(await repository.findPublished({ filters, limit: 12, offset: 0 })).toEqual([]);
      expect(await repository.countPublished(filters)).toBe(0);
    });
  });

  test("đếm theo phường đủ mọi tin, phường mẫu có trong danh mục hiện hành", async () => {
    const areas = await repository.countPublishedByWard();
    expect(areas.reduce((sum, area) => sum + area.total, 0)).toBe(await repository.countPublished(NO_FILTERS));
    const known = new Set(createWardDirectory().wardNames());
    expect(areas.filter((area) => !known.has(area.ward))).toEqual([]);
  });

  test("phòng tương tự: đang hiển thị, khác phòng gốc, đúng khoảng giá, cùng phường trước", async () => {
    const all = await repository.findPublished({ filters: NO_FILTERS, limit: 100, offset: 0 });
    let withSameWard = 0;
    for (const base of all.slice(0, 20)) {
      const range = { minRent: base.monthlyRent * 0.7, maxRent: base.monthlyRent * 1.3 };
      const inRange = all.filter((r) => r.id !== base.id && r.monthlyRent >= range.minRent && r.monthlyRent <= range.maxRent);
      const similar = await repository.findSimilar({ ...base, minRent: Math.ceil(range.minRent), maxRent: Math.floor(range.maxRent), limit: 3 });
      expect(similar).toHaveLength(Math.min(3, inRange.length));
      expect(similar.every((r) => inRange.some((x) => x.id === r.id))).toBe(true);
      const sameWard = Math.min(3, inRange.filter((r) => r.ward === base.ward).length);
      expect(similar.slice(0, sameWard).every((r) => r.ward === base.ward)).toBe(true);
      withSameWard += sameWard;
    }
    expect(withSameWard).toBeGreaterThan(0);
  });

  test("tin nào cũng có ít nhất 1 phòng ngủ", async () => {
    const rows = await repository.findPublished({ filters: NO_FILTERS, limit: 100, offset: 0 });
    expect(rows.filter((r) => r.bedrooms < 1)).toEqual([]);
    await expect(db.update(listings).set({ bedrooms: 0 }).where(eq(listings.id, rows[0]!.id))).rejects.toThrow();
  });

  test("chi tiết có đủ ảnh theo thứ tự, tiện ích và nội quy", async () => {
    const [first] = await repository.findPublished({ filters: NO_FILTERS, limit: 1, offset: 0 });
    const detail = await repository.findPublishedById(first!.id);
    expect(detail?.imageKeys).toHaveLength(3);
    expect(detail?.imageKeys[0]).toBe(first!.coverImageKey);
    expect(detail?.amenities.length).toBeGreaterThan(0);
    expect(detail?.houseRules).not.toBe("");
    expect(detail?.fees.map((fee) => fee.type)).toEqual([...FEE_TYPES]);
  });

  test.each(["pending", "rejected", "rented", "hidden"] as const)("không xem được chi tiết tin %s", async (status) => {
    const [first] = await repository.findPublished({ filters: NO_FILTERS, limit: 1, offset: 0 });
    await db.update(listings).set({ status }).where(eq(listings.id, first!.id));
    expect(await repository.findPublishedById(first!.id)).toBeNull();
    expect(await repository.findPublishedByIds([first!.id])).toEqual([]);
    await db.update(listings).set({ status: "published" }).where(eq(listings.id, first!.id));
  });

  test("id sai định dạng hoặc không tồn tại thì trả null", async () => {
    expect(await repository.findPublishedById("abc")).toBeNull();
    const [first] = await repository.findPublished({ filters: NO_FILTERS, limit: 1, offset: 0 });
    expect(await repository.findPublishedByIds(["abc", first!.id])).toEqual([first]);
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
