import { and, eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { distanceKm, pointOf } from "@/core/geo";
import { AccountLockedError } from "@/core/accounts/lock-account";
import { STATUS_CHANGES } from "@/core/listings/change-status";
import { cleanDraft } from "@/core/listings/draft";
import { FEE_TYPES } from "@/core/listings/fees";
import { newImageKey } from "@/core/listings/images";
import type { NewListing } from "@/core/listings/ports";
import { NO_FILTERS, type ListingFilters, type ListingSort } from "@/core/listings/listing-filters";
import { changeOf } from "@/core/listings/saved-changes";
import { streetName } from "@/core/listings/streets";
import { KITCHEN_CODES, type ListingStatus } from "@/core/listings/types";
import { createSchoolDirectory } from "@/infrastructure/areas/school-directory";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { createAccountGateway } from "@/infrastructure/auth/account-gateway";
import { createAccountStore } from "@/infrastructure/auth/account-store";
import { createReportStore } from "@/infrastructure/postgres/report-store";
import { createReviewStore } from "@/infrastructure/postgres/review-store";
import { createSavedFilterStore } from "@/infrastructure/postgres/saved-filter-store";
import { createViewCounter } from "@/infrastructure/postgres/view-counter";
import { createRateLimiter } from "@/infrastructure/postgres/rate-limiter";
import { createDatabase } from "@/infrastructure/postgres/client";
import { checkMigrations, pingDatabase } from "@/infrastructure/postgres/database-health";
import { createErrorLog } from "@/infrastructure/postgres/error-log";
import { createFavoriteStore } from "@/infrastructure/postgres/favorite-store";
import { createListingDraftStore } from "@/infrastructure/postgres/listing-draft-store";
import { createPostgresListingRepository } from "@/infrastructure/postgres/listing-repository";
import { createMemberStore } from "@/infrastructure/postgres/member-store";
import { createOwnListingStore } from "@/infrastructure/postgres/own-listing-store";
import { checkRestoredCopy } from "@/infrastructure/postgres/restored-copy";
import { clearSampleData, seedSampleData } from "@/infrastructure/postgres/sample-data";
import { SAMPLE_COUNT } from "@/infrastructure/postgres/sample-listings";
import { accounts, adminActions, amenities, errorGroups, listingAmenities, listingImages, listings, profiles, rateLimits, reports, sessions, verifications } from "@/infrastructure/postgres/schema";

// Chỉ trỏ vào cơ sở dữ liệu dùng riêng cho test.
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("trên PostgreSQL thường", () => {
  const { db, close } = createDatabase(url ?? "postgresql://localhost/unused");
  const schools = createSchoolDirectory();
  const repository = createPostgresListingRepository(db, schools);

  const admin = "99999999-9999-4999-8999-999999999999";
  const addAdmin = () => db.insert(profiles).values({ id: admin, fullName: "Quản trị", role: "admin" });

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "db/migrations" });
    await seedSampleData(db);
  });
  afterAll(close);

  test("seed lại không tạo bản trùng", async () => {
    await db.insert(amenities).values({ code: "kitchen", name: "Bếp" });
    await seedSampleData(db);
    expect(await db.$count(listings, eq(listings.isSample, true))).toBe(SAMPLE_COUNT);
    expect(await db.$count(amenities, eq(amenities.code, "kitchen"))).toBe(0);
  });

  test("chỉ hiện tin đang hiển thị, mặc định giá giảm dần, sắp xếp được theo giá tăng và mới nhất", async () => {
    const rows = await repository.findPublished({ filters: NO_FILTERS, limit: 1000, offset: 0 });
    const statuses = await db.select({ id: listings.id, status: listings.status, createdAt: listings.createdAt }).from(listings);
    const byId = new Map(statuses.map((s) => [s.id, s]));
    expect(rows.length).toBe(await repository.countPublished(NO_FILTERS));
    expect(rows.length).toBeLessThan(SAMPLE_COUNT);
    expect(rows.every((r) => byId.get(r.id)?.status === "published" && r.coverImageKey)).toBe(true);
    const time = (id: string) => byId.get(id)!.createdAt.getTime();
    const newest = (a: { id: string }, b: { id: string }) => time(b.id) - time(a.id);
    const idsBy = async (sort: ListingSort) =>
      (await repository.findPublished({ filters: { ...NO_FILTERS, sort }, limit: 1000, offset: 0 })).map((r) => r.id);
    const sorted = (compare: (a: (typeof rows)[number], b: (typeof rows)[number]) => number) => rows.toSorted(compare).map((r) => r.id);
    expect(rows.map((r) => r.id)).toEqual(sorted((a, b) => b.monthlyRent - a.monthlyRent || newest(a, b)));
    expect(await idsBy("gia_tang")).toEqual(sorted((a, b) => a.monthlyRent - b.monthlyRent || newest(a, b)));
    expect(await idsBy("moi_nhat")).toEqual(sorted(newest));
  });

  test("các trang nối lại đủ mọi tin, không trùng", async () => {
    const all = await repository.findPublished({ filters: NO_FILTERS, limit: 1000, offset: 0 });
    const pages = await Promise.all(
      Array.from({ length: Math.ceil(all.length / 12) }, (_, page) => page * 12).map((offset) => repository.findPublished({ filters: NO_FILTERS, limit: 12, offset })),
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
      const actual = await repository.findPublished({ filters, limit: 1000, offset: 0 });
      expect(actual.map((r) => r.id).toSorted()).toEqual(expected.toSorted());
      expect(await repository.countPublished(filters)).toBe(expected.length);
      expect(expected.length).toBeGreaterThan(0);
      expect(expected.length).toBeLessThan(await repository.countPublished(NO_FILTERS));
    };

    test("tên đường, địa chỉ có hay không có chữ Đường", () =>
      expectSame({ street: "Lý Thường Kiệt" }, (r) => r.street === "Đường Lý Thường Kiệt"));
    test("mọi lựa chọn tên đường đều ra đúng số phòng đã ghi", async () => {
      for (const { street, ward, total } of await repository.countPublishedByStreet()) {
        expect(await repository.countPublished({ ...NO_FILTERS, area: ward, street: streetName(street) })).toBe(total);
      }
    });
    test("gần trường: khớp với cách tính trong core", async () => {
      const hcmut = schools.find("hcmut")!;
      await expectSame({ school: "hcmut" }, (r) => distanceKm(pointOf(r)!, hcmut) <= 3);
      await expectSame({ school: "hcmut", radiusKm: 5 }, (r) => distanceKm(pointOf(r)!, hcmut) <= 5);
    });
    test("xếp gần trường trước", async () => {
      const uit = schools.find("uit")!;
      const all = await db.select().from(listings);
      const rows = await repository.findPublished({ filters: { ...NO_FILTERS, school: "uit", sort: "gan_truong" }, limit: 1000, offset: 0 });
      const distances = rows.map((r) => distanceKm(pointOf(all.find((l) => l.id === r.id)!)!, uit));
      expect(distances.length).toBeGreaterThan(3);
      rows.forEach((r, i) => expect(r.distanceKm).toBeCloseTo(distances[i]!, 6));
      expect(distances).toEqual(distances.toSorted((a, b) => a - b));
    });
    test("trường không tồn tại thì không có phòng", async () => {
      expect(await repository.countPublished({ ...NO_FILTERS, school: "khong_co" })).toBe(0);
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
    const areas = await repository.countPublishedByStreet();
    expect(areas.reduce((sum, area) => sum + area.total, 0)).toBe(await repository.countPublished(NO_FILTERS));
    const known = new Set(createWardDirectory().wardNames());
    expect(areas.filter((area) => !known.has(area.ward))).toEqual([]);
  });

  test("phòng tương tự: đang hiển thị, khác phòng gốc, đúng khoảng giá, cùng phường trước", async () => {
    const all = await repository.findPublished({ filters: NO_FILTERS, limit: 1000, offset: 0 });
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
    const rows = await repository.findPublished({ filters: NO_FILTERS, limit: 1000, offset: 0 });
    expect(rows.filter((r) => r.bedrooms < 1)).toEqual([]);
    await expect(db.update(listings).set({ bedrooms: 0 }).where(eq(listings.id, rows[0]!.id))).rejects.toThrow();
  });

  test("chi tiết có đủ ảnh theo thứ tự, tiện ích và nội quy", async () => {
    const [first] = await repository.findPublished({ filters: NO_FILTERS, limit: 1, offset: 0 });
    const detail = await repository.findPublishedById(first!.id);
    expect(detail?.imageKeys.length).toBeGreaterThanOrEqual(3);
    expect(detail?.imageKeys[0]).toBe(first!.coverImageKey);
    expect(detail?.amenities.length).toBeGreaterThan(0);
    expect(detail?.houseRules).not.toBe("");
    const feeTypes = detail?.fees.map((fee) => fee.type) ?? [];
    expect(feeTypes.length).toBeGreaterThan(1);
    // Phí luôn theo thứ tự cố định, dù mỗi phòng có các loại phí khác nhau.
    expect(feeTypes).toEqual(FEE_TYPES.filter((type) => feeTypes.includes(type)));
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

  describe("đăng ký", () => {
    const gateway = createAccountGateway(db, "khoa-chi-dung-cho-test-0123456789-abcdef");
    const input = { fullName: "Nguyễn Văn An", email: "An@Example.com", password: "mat-khau-dai", role: "renter" as const };
    afterAll(() => db.delete(profiles).where(eq(profiles.isSample, false)));

    test("tạo người thuê, email chữ thường, mật khẩu đã băm", async () => {
      expect(await gateway.register(input)).toBe("created");
      const [profile] = await db.select().from(profiles).where(eq(profiles.email, "an@example.com"));
      expect(profile).toMatchObject({ fullName: "Nguyễn Văn An", role: "renter", emailVerified: false, isSample: false });
      const [account] = await db.select().from(accounts).where(eq(accounts.userId, profile!.id));
      expect(account!.providerId).toBe("credential");
      expect(account!.password).toBeTruthy();
      expect(account!.password).not.toContain(input.password);
    });

    test("email đã dùng thì không tạo thêm và không đổi tài khoản cũ", async () => {
      expect(await gateway.register({ fullName: "Người Khác", email: "AN@example.com", password: "mat-khau-khac", role: "landlord" })).toBe("email_taken");
      const rows = await db.select().from(profiles).where(eq(profiles.email, "an@example.com"));
      expect(rows.map((r) => r.fullName)).toEqual(["Nguyễn Văn An"]);
    });

    test("hai yêu cầu cùng lúc chỉ tạo một tài khoản", async () => {
      const twice = { ...input, email: "cung-luc@example.com" };
      const results = await Promise.all([gateway.register(twice), gateway.register(twice)]);
      expect(results.toSorted()).toEqual(["created", "email_taken"]);
      expect(await db.$count(profiles, eq(profiles.email, twice.email))).toBe(1);
    });

    test("lưu đúng vai trò chủ trọ", async () => {
      expect(await gateway.register({ ...input, email: "chu-tro@example.com", role: "landlord" })).toBe("created");
      const [profile] = await db.select().from(profiles).where(eq(profiles.email, "chu-tro@example.com"));
      expect(profile!.role).toBe("landlord");
    });

    test("gọi thẳng adapter với vai trò admin cũng không tạo được admin", async () => {
      const sneaky = { ...input, email: "admin-gia@example.com", role: "admin" as "renter" };
      expect(await gateway.register(sneaky)).toBe("created");
      const [profile] = await db.select().from(profiles).where(eq(profiles.email, sneaky.email));
      expect(profile!.role).toBe("renter");
    });

    test("đăng nhập đúng thì mở phiên và đọc được người dùng", async () => {
      const session = await gateway.open("chu-tro@example.com", input.password);
      expect(session!.expiresAt.getTime()).toBeGreaterThan(Date.now());
      expect(await gateway.findUser(session!.token)).toEqual({ id: expect.any(String), fullName: "Nguyễn Văn An", email: "chu-tro@example.com", emailVerified: false, phone: null, phoneVerified: false, role: "landlord" });
    });

    test.each([
      ["an@example.com", "sai-mat-khau"],
      ["khong-co@example.com", "mat-khau-dai"],
      ["khong-phai-email", "mat-khau-dai"],
    ])("đăng nhập sai không mở phiên: %s", async (email, password) => {
      const before = await db.$count(sessions);
      expect(await gateway.open(email, password)).toBeNull();
      expect(await db.$count(sessions)).toBe(before);
    });

    test("phiên giả hoặc hết hạn không đọc được người dùng", async () => {
      expect(await gateway.findUser("phien-gia")).toBeNull();
      const session = await gateway.open("an@example.com", input.password);
      await db.update(sessions).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(sessions.token, session!.token));
      expect(await gateway.findUser(session!.token)).toBeNull();
    });

    test("đăng xuất chỉ hủy đúng phiên đó, gọi lại không lỗi", async () => {
      const [phone, laptop, other] = await Promise.all([
        gateway.open("an@example.com", input.password),
        gateway.open("an@example.com", input.password),
        gateway.open("chu-tro@example.com", input.password),
      ]);
      await gateway.close(phone!.token);
      await gateway.close(phone!.token);
      expect(await gateway.findUser(phone!.token)).toBeNull();
      expect(await gateway.findUser(laptop!.token)).not.toBeNull();
      expect(await gateway.findUser(other!.token)).not.toBeNull();
    });
  });

  describe("quản lý tài khoản", () => {
    const gateway = createAccountGateway(db, "khoa-chi-dung-cho-test-0123456789-abcdef");
    const store = createAccountStore(db);
    const password = "mat-khau-dai";
    type Person = { email: string; token: string; id: string };
    /** Mỗi test dùng hai người mới, để chắc rằng thao tác của An không đụng tới Bình. */
    async function twoPeople(name: string) {
      const people: Person[] = [];
      for (const who of ["an", "binh"]) {
        const email = `${name}-${who}@example.com`;
        await gateway.register({ fullName: who, email, password, role: "landlord" });
        const { token } = (await gateway.open(email, password))!;
        people.push({ email, token, id: (await gateway.findUser(token))!.id });
      }
      return people as [Person, Person];
    }
    afterAll(() => db.delete(profiles).where(eq(profiles.isSample, false)));

    test("sửa hồ sơ không đổi hồ sơ người khác", async () => {
      const [an, binh] = await twoPeople("ho-so");
      await store.updateProfile(an.id, { fullName: "Tên Mới", phone: "0901234567" });
      expect(await gateway.findUser(an.token)).toMatchObject({ fullName: "Tên Mới", phone: "0901234567", role: "landlord" });
      expect(await gateway.findUser(binh.token)).toMatchObject({ fullName: "binh", phone: null });
    });

    test("xác thực số điện thoại: chỉ đúng số admin đã thấy, đổi số thì mất, có ghi nhật ký", async () => {
      const [an, binh] = await twoPeople("xac-thuc-so");
      const members = createMemberStore(db);
      const isVerified = async (token: string) => (await gateway.findUser(token))!.phoneVerified;
      const phone = "0901234567";
      for (const { id } of [an, binh]) await store.updateProfile(id, { fullName: "Tên", phone });
      expect(await members.verifyPhone(an.id, an.id, "0901234568")).toBe(false);
      expect(await members.verifyPhone(an.id, "sai-dinh-dang", phone)).toBe(false);
      expect((await Promise.all([1, 2].map(() => members.verifyPhone(an.id, an.id, phone)))).toSorted()).toEqual([false, true]);
      expect([await isVerified(an.token), await isVerified(binh.token)]).toEqual([true, false]);

      await store.updateProfile(an.id, { fullName: "Tên khác", phone });
      expect(await isVerified(an.token)).toBe(true);
      await store.updateProfile(an.id, { fullName: "Tên khác", phone: "0901234569" });
      expect(await isVerified(an.token)).toBe(false);
      await store.updateProfile(an.id, { fullName: "Tên khác", phone });
      expect(await isVerified(an.token)).toBe(false);

      expect(await members.verifyPhone(an.id, an.id, phone)).toBe(true);
      expect([await members.unverifyPhone(an.id, an.id), await members.unverifyPhone(an.id, an.id)]).toEqual([true, false]);
      const log = await db.select({ action: adminActions.action }).from(adminActions).where(eq(adminActions.memberId, an.id));
      expect(log.map(({ action }) => action).toSorted()).toEqual(["unverify_phone", "verify_phone", "verify_phone"]);
      await db.delete(adminActions).where(eq(adminActions.memberId, an.id));
    });

    test("đổi mật khẩu hủy các phiên khác của mình, không đụng người khác", async () => {
      const [an, binh] = await twoPeople("doi-mk");
      const phone = (await gateway.open(an.email, password))!;
      const change = { current: password, next: "mat-khau-moi", sessionToken: an.token };
      expect(await store.changePassword(an.id, { ...change, current: "sai-mat-khau" })).toBe(false);
      expect(await gateway.findUser(phone.token)).not.toBeNull();

      expect(await store.changePassword(an.id, change)).toBe(true);
      expect(await gateway.findUser(an.token)).not.toBeNull();
      expect(await gateway.findUser(phone.token)).toBeNull();
      expect(await gateway.open(an.email, password)).toBeNull();
      expect(await gateway.open(an.email, "mat-khau-moi")).not.toBeNull();
      expect(await gateway.findUser(binh.token)).not.toBeNull();
      expect(await gateway.open(binh.email, password)).not.toBeNull();
    });

    test("tìm đúng ảnh trong nháp của mình", async () => {
      const [an, binh] = await twoPeople("anh");
      const [mine, theirs] = [newImageKey(an.id, "image/jpeg"), newImageKey(binh.id, "image/jpeg")];
      const drafts = createListingDraftStore(db);
      await drafts.create(an.id, cleanDraft({ images: [mine, theirs] }));
      await drafts.create(binh.id, cleanDraft({ images: [theirs] }));
      expect(await store.imageKeysOf(an.id)).toEqual([mine]);
    });

    test("xóa tài khoản xóa luôn tin của mình, giữ nguyên người khác", async () => {
      const [an, binh] = await twoPeople("xoa");
      for (const { id } of [an, binh]) {
        await db.insert(listings).values({
          ownerId: id, title: "Phòng thử", description: "Thử", roomType: "room", monthlyRent: 1, areaSqm: 10, maxOccupants: 1,
          street: "Thử", ward: "Thử", legacyArea: "Thử", latitude: 10, longitude: 106,
        });
      }
      expect(await store.deleteAccount(an.id, "sai-mat-khau")).toBe(false);
      expect(await gateway.findUser(an.token)).not.toBeNull();
      expect(await store.deleteAccount(an.id, password)).toBe(true);
      expect(await gateway.findUser(an.token)).toBeNull();
      expect(await gateway.open(an.email, password)).toBeNull();
      expect(await db.$count(listings, eq(listings.ownerId, an.id))).toBe(0);
      expect(await gateway.findUser(binh.token)).not.toBeNull();
      expect(await db.$count(listings, eq(listings.ownerId, binh.id))).toBe(1);
    });
  });

  describe("mã gửi qua email", () => {
    const gateway = createAccountGateway(db, "khoa-chi-dung-cho-test-0123456789-abcdef");
    const store = createAccountStore(db);
    const password = "mat-khau-dai";
    const isVerified = async (email: string) => (await db.select().from(profiles).where(eq(profiles.email, email)))[0]!.emailVerified;
    beforeAll(async () => {
      for (const who of ["an", "binh"]) await gateway.register({ fullName: who, email: `${who}@example.com`, password, role: "renter" });
    });
    afterAll(() => db.delete(profiles).where(eq(profiles.isSample, false)));

    test("mã xác nhận chỉ dùng một lần, chỉ xác nhận đúng người", async () => {
      const code = (await store.createCode("verify_email", "an@example.com", 60))!;
      expect(JSON.stringify(await db.select().from(verifications))).not.toContain(code);
      expect(await store.verifyEmail("ma-sai")).toBe(false);
      const results = await Promise.all([store.verifyEmail(code), store.verifyEmail(code)]);
      expect(results.toSorted()).toEqual([false, true]);
      expect(await isVerified("an@example.com")).toBe(true);
      expect(await isVerified("binh@example.com")).toBe(false);
    });

    test("mã cũ, mã hết hạn hoặc mã khác mục đích không dùng được", async () => {
      const old = (await store.createCode("verify_email", "binh@example.com", 60))!;
      const reset = (await store.createCode("reset_password", "binh@example.com", 60))!;
      const expired = (await store.createCode("verify_email", "binh@example.com", -1))!;
      for (const code of [old, reset, expired]) expect(await store.verifyEmail(code)).toBe(false);
      expect(await store.createCode("verify_email", "khong-co@example.com", 60)).toBeNull();
    });

    test("đặt lại mật khẩu hủy mọi phiên của đúng người đó, mã chỉ dùng một lần", async () => {
      const an = (await gateway.open("an@example.com", password))!;
      const binh = (await gateway.open("binh@example.com", password))!;
      const code = (await store.createCode("reset_password", "an@example.com", 30))!;
      expect(await store.resetPassword(code, "mat-khau-moi")).toBe("an@example.com");
      expect(await store.resetPassword(code, "mat-khau-khac")).toBeNull();
      expect(await gateway.findUser(an.token)).toBeNull();
      expect(await gateway.open("an@example.com", password)).toBeNull();
      expect(await gateway.open("an@example.com", "mat-khau-moi")).not.toBeNull();
      expect(await gateway.findUser(binh.token)).not.toBeNull();
      expect(await gateway.open("binh@example.com", password)).not.toBeNull();
    });

    test("tự đổi mật khẩu thì liên kết đặt lại đã gửi hết hiệu lực", async () => {
      const { token } = (await gateway.open("binh@example.com", password))!;
      const { id } = (await gateway.findUser(token))!;
      const code = (await store.createCode("reset_password", "binh@example.com", 30))!;
      expect(await store.changePassword(id, { current: password, next: "mat-khau-moi", sessionToken: token })).toBe(true);
      expect(await store.resetPassword(code, "mat-khau-khac")).toBeNull();
    });
  });

  describe("tin nháp", () => {
    const drafts = createListingDraftStore(db);
    const draft = (title: string) => cleanDraft({ title });
    let an: string, binh: string;
    beforeAll(async () => {
      const people = await db.insert(profiles).values(["An", "Bình"].map((fullName) => ({ fullName, role: "landlord" as const }))).returning();
      [an, binh] = people.map(({ id }) => id) as [string, string];
      await addAdmin();
    });
    afterAll(() => db.delete(profiles).where(eq(profiles.isSample, false)));

    test("lưu, đọc lại và sửa nháp của mình", async () => {
      const id = await drafts.create(an, draft("Phòng một"));
      expect(await drafts.find(an, id)).toEqual(draft("Phòng một"));
      expect(await drafts.update(an, id, draft("Phòng hai"))).toBe(true);
      expect(await drafts.find(an, id)).toEqual(draft("Phòng hai"));
      expect(await drafts.count(an)).toBe(1);
    });

    test("người khác không đọc, không sửa được nháp", async () => {
      const id = await drafts.create(an, draft("Của An"));
      expect(await drafts.find(binh, id)).toBeNull();
      expect(await drafts.update(binh, id, draft("Bình sửa"))).toBe(false);
      expect(await drafts.find(an, id)).toEqual(draft("Của An"));
      expect(await drafts.find(an, "sai-dinh-dang")).toBeNull();
    });

    test("gửi duyệt: chỉ chủ nháp gửi được, bấm hai lần chỉ có một tin chờ duyệt", async () => {
      const images = [newImageKey(an, "image/jpeg"), newImageKey(an, "image/jpeg")];
      const listing: NewListing = {
        title: "Phòng chờ duyệt", description: "Mô tả", houseRules: "", roomType: "room", monthlyRent: 3_000_000, deposit: 0, areaSqm: 20,
        bedrooms: 1, maxOccupants: 2, houseNumber: "12/5", street: "Lý Thường Kiệt", ward: "Phường Diên Hồng", legacyArea: "", latitude: null, longitude: null,
        fees: [{ type: "water", unit: "per_m3", amount: 0 }], imageKeys: images, amenityCodes: ["wifi"],
      };
      const id = await drafts.create(an, draft("Sắp gửi"));
      expect(await drafts.submit(binh, id, () => listing)).toBeNull();
      expect(await drafts.submit(an, id, () => null)).toBeNull();
      expect(await drafts.find(an, id)).not.toBeNull();

      expect(await drafts.hasSame(an, listing)).toBe(false);
      const results = await Promise.all([drafts.submit(an, id, () => listing), drafts.submit(an, id, () => listing)]);
      expect(await drafts.hasSame(an, { ...listing, title: "PHÒNG chờ duyệt" })).toBe(true);
      expect(await drafts.hasSame(an, { ...listing, houseNumber: "12/6" })).toBe(false);
      expect(await drafts.hasSame(binh, listing)).toBe(false);
      const [listingId] = results.filter((result) => result !== null);
      expect(results.filter((result) => result === null)).toHaveLength(1);
      expect(await drafts.find(an, id)).toBeNull();
      const [row] = await db.select().from(listings).where(eq(listings.ownerId, an));
      expect(row).toMatchObject({ id: listingId, status: "pending", isVerified: false, isSample: false, houseNumber: "12/5" });
      expect(await db.$count(listings, eq(listings.ownerId, an))).toBe(1);

      // Chưa duyệt thì không ai thấy. Duyệt rồi thì đủ ảnh, phí và tiện ích.
      expect(await repository.findPublishedById(listingId!)).toBeNull();

      // Chủ trọ thấy tin của mình ở mọi trạng thái, người khác thì không.
      const own = createOwnListingStore(db);
      expect(await own.list(an)).toMatchObject([{ id: listingId, title: "Phòng chờ duyệt", status: "pending", coverImageKey: images[0] }]);
      expect(await own.find(an, listingId!)).toMatchObject({ status: "pending", detail: { houseNumber: "12/5", imageKeys: images } });
      expect(await own.list(binh)).toEqual([]);
      // Admin chỉ thấy tin thật đang chờ, dữ liệu mẫu chờ duyệt không lẫn vào.
      const reviews = createReviewStore(db);
      expect(await db.$count(listings, eq(listings.status, "pending"))).toBeGreaterThan(1);
      expect(await reviews.listPending()).toMatchObject([{ id: listingId, landlordName: "An", coverImageKey: images[0] }]);
      expect(await reviews.findPending(listingId!)).toMatchObject({ houseNumber: "12/5", imageKeys: images, amenities: ["Wifi"] });
      const [sample] = await db.select().from(listings).where(and(eq(listings.status, "pending"), eq(listings.isSample, true)));
      expect(await reviews.findPending(sample!.id)).toBeNull();
      expect(await reviews.findPending("sai-dinh-dang")).toBeNull();
      expect(await own.find(binh, listingId!)).toBeNull();
      expect(await own.find(an, "sai-dinh-dang")).toBeNull();
      expect(await reviews.approve(admin, sample!.id, sample!.updatedAt)).toBe(false);
      expect(await reviews.approve(admin, "sai-dinh-dang", new Date())).toBe(false);
      expect(await reviews.reject(admin, sample!.id, sample!.updatedAt, "Ảnh mờ")).toBe(false);
      expect(await reviews.reject(admin, "sai-dinh-dang", new Date(), "Ảnh mờ")).toBe(false);
      // Từ chối thì lưu lý do, rời danh sách chờ và không ai duyệt hay từ chối lại được.
      const seen = async () => (await reviews.findPending(listingId!))!.updatedAt;
      const firstSeen = await seen();
      expect(await reviews.reject(admin, listingId!, new Date(Number.NaN), "Ảnh mờ")).toBe(false);
      expect(await reviews.reject(admin, listingId!, firstSeen, "Ảnh mờ")).toBe(true);
      const [rejected] = await db.select().from(listings).where(eq(listings.id, listingId!));
      expect(rejected).toMatchObject({ status: "rejected", rejectionReason: "Ảnh mờ" });
      expect(await reviews.listPending()).toEqual([]);
      expect(await repository.findPublishedById(listingId!)).toBeNull();
      // Chỉ chủ tin đọc được lý do.
      expect(await own.find(an, listingId!)).toMatchObject({ status: "rejected", rejectionReason: "Ảnh mờ" });
      expect(await own.find(binh, listingId!)).toBeNull();
      expect(await reviews.reject(admin, listingId!, rejected!.updatedAt, "Lý do khác")).toBe(false);
      expect(await reviews.approve(admin, listingId!, rejected!.updatedAt)).toBe(false);

      // Chỉ chủ tin sửa được. Sửa xong thì chờ duyệt lại với nội dung mới, phần cũ được thay hết.
      const edited: NewListing = { ...listing, title: "Phòng đã sửa", fees: [{ type: "electricity", unit: "per_kwh", amount: 3500 }], imageKeys: images.toReversed(), amenityCodes: [] };
      expect(await own.update(binh, listingId!, edited, "pending")).toBe(false);
      expect(await own.update(an, "sai-dinh-dang", edited, "pending")).toBe(false);
      expect(await own.find(an, listingId!)).toMatchObject({ status: "rejected", detail: { title: "Phòng chờ duyệt", imageKeys: images } });
      // Không dùng đường "giữ nguyên hiển thị" để tự đưa tin bị từ chối lên được.
      expect(await own.update(an, listingId!, edited, "published")).toBe(false);
      expect(await reviews.findPrevious(listingId!)).toBeNull();
      expect(await own.update(an, listingId!, edited, "pending")).toBe(true);
      const previous = { rejectionReason: "Ảnh mờ", content: { title: "Phòng chờ duyệt", imageKeys: images, amenities: ["Wifi"], fees: listing.fees } };
      expect(await reviews.findPrevious(listingId!)).toMatchObject(previous);
      // Sửa tiếp khi đang chờ thì vẫn so với bản admin đã xem. Người khác sửa không được nên không đụng tới bản cũ.
      expect(await own.update(an, listingId!, { ...edited, title: "Sửa lần hai" }, "pending")).toBe(true);
      expect(await own.update(binh, listingId!, listing, "pending")).toBe(false);
      expect(await reviews.findPrevious(listingId!)).toMatchObject(previous);
      expect(await reviews.findPrevious("sai-dinh-dang")).toBeNull();
      expect(await own.update(an, listingId!, edited, "pending")).toBe(true);
      expect(await own.find(an, listingId!)).toMatchObject({ status: "pending", detail: { title: "Phòng đã sửa", fees: edited.fees, imageKeys: edited.imageKeys, amenities: [] } });
      // Admin đang mở bản cũ thì không duyệt hay từ chối được bản mới chưa xem.
      expect(await reviews.approve(admin, listingId!, firstSeen)).toBe(false);
      expect(await reviews.reject(admin, listingId!, firstSeen, "Ảnh mờ")).toBe(false);
      // Tin đã cho thuê thì không sửa được. Tin ẩn sửa được, nhưng không dùng việc sửa để tự hiện lại.
      const setStatus = (status: ListingStatus) => db.update(listings).set({ status }).where(eq(listings.id, listingId!));
      await setStatus("rented");
      for (const status of ["pending", "hidden", "published"] as const) expect(await own.update(an, listingId!, listing, status)).toBe(false);
      await setStatus("hidden");
      expect(await own.update(an, listingId!, listing, "published")).toBe(false);
      expect(await own.update(an, listingId!, listing, "hidden")).toBe(true);
      expect(await own.find(an, listingId!)).toMatchObject({ status: "hidden" });
      // Tin không còn chờ duyệt thì không có gì để so. Gửi duyệt lại từ tin đã duyệt thì so với bản đã duyệt.
      expect(await reviews.findPrevious(listingId!)).toBeNull();
      expect(await own.update(an, listingId!, edited, "pending")).toBe(true);
      expect(await reviews.findPrevious(listingId!)).toMatchObject({ rejectionReason: null, content: { title: "Phòng chờ duyệt" } });
      await db.update(listings).set({ status: "pending", rejectionReason: "Cũ" }).where(eq(listings.id, listingId!));
      expect(await own.update(an, listingId!, listing, "pending")).toBe(true);
      const latest = await seen();
      // Tin chờ duyệt lại thì không hiện lý do cũ.
      expect(await own.find(an, listingId!)).toMatchObject({ status: "pending", rejectionReason: null });
      expect((await Promise.all([reviews.approve(admin, listingId!, latest), reviews.approve(admin, listingId!, latest)])).toSorted()).toEqual([false, true]);
      expect(await reviews.listPending()).toEqual([]);
      expect(await repository.findPublishedById(listingId!)).toMatchObject({ houseNumber: "12/5", imageKeys: images, fees: listing.fees, amenities: ["Wifi"], latitude: null, longitude: null });
      // Tin chưa có vị trí vẫn tìm thấy theo khu vực, nhưng không nằm trong bán kính của trường nào.
      const ids = async (filters: Partial<ListingFilters>) => (await repository.findPublished({ filters: { ...NO_FILTERS, ...filters }, limit: 2000, offset: 0 })).map((row) => row.id);
      expect(await ids({ area: "Phường Diên Hồng" })).toContain(listingId);
      expect(await ids({ school: "hcmut", radiusKm: 5 })).not.toContain(listingId);
    });

    test("danh sách và nút xóa chỉ đụng tới nháp của mình", async () => {
      const id = await drafts.create(binh, draft("Cũ"));
      const newer = await drafts.create(binh, draft("Mới"));
      expect((await drafts.list(binh)).map(({ title }) => title)).toEqual(["Mới", "Cũ"]);
      await drafts.remove(an, id);
      expect(await drafts.count(binh)).toBe(2);
      await drafts.remove(binh, id);
      expect((await drafts.list(binh)).map((row) => row.id)).toEqual([newer]);
    });
  });

  describe("quản lý tin đã gửi", () => {
    const own = createOwnListingStore(db);
    let an: string, binh: string;
    const add = async (ownerId: string, title: string, status: ListingStatus = "published") => {
      const [row] = await db.insert(listings).values({
        ownerId, title, status, description: "Mô tả", roomType: "room", monthlyRent: 3_000_000, areaSqm: 20, maxOccupants: 2, street: "Lý Thường Kiệt", ward: "Phường Diên Hồng", legacyArea: "",
      }).returning();
      return row!.id;
    };
    beforeAll(async () => {
      const people = await db.insert(profiles).values(["An", "Bình"].map((fullName) => ({ fullName, role: "landlord" as const }))).returning();
      [an, binh] = people.map(({ id }) => id) as [string, string];
      await addAdmin();
    });
    afterAll(() => db.delete(profiles).where(eq(profiles.isSample, false)));

    test("đổi trạng thái: chỉ chủ tin, và chỉ từ trạng thái cho phép", async () => {
      const id = await add(an, "Đổi trạng thái");
      expect(await own.changeStatus(binh, id, ["published"], "hidden")).toBe(false);
      expect(await own.changeStatus(an, "sai-dinh-dang", ["published"], "hidden")).toBe(false);
      expect(await repository.findPublishedById(id)).not.toBeNull();
      expect(await own.changeStatus(an, id, ["published"], "hidden")).toBe(true);
      expect(await repository.findPublishedById(id)).toBeNull();
      expect(await own.changeStatus(an, id, ["published"], "hidden")).toBe(false);
      expect(await own.changeStatus(an, id, ["hidden"], "published")).toBe(true);
      expect(await repository.findPublishedById(id)).not.toBeNull();
    });

    test("đếm lượt xem: không tính chủ tin và tin đang ẩn, không đổi ngày cập nhật", async () => {
      const views = createViewCounter(db);
      const [id, hidden] = [await add(an, "Đếm lượt xem"), await add(an, "Đang ẩn", "hidden")];
      const before = (await own.find(an, id))!.detail.updatedAt;
      await Promise.all([views.add(id, null), views.add(id, null), views.add(id, binh), views.add(id, an), views.add(hidden, null), views.add("sai-dinh-dang", null)]);
      const counts = new Map((await own.list(an)).map((row) => [row.id, row.viewCount]));
      expect([counts.get(id), counts.get(hidden)]).toEqual([3, 0]);
      expect((await own.find(an, id))!.detail.updatedAt).toEqual(before);
    });

    test("tin khác của cùng chủ trọ: chỉ tin đang hiển thị, không gồm tin đang xem", async () => {
      const current = await add(binh, "Đang xem");
      const [other] = [await add(binh, "Tin khác"), await add(binh, "Chờ duyệt", "pending"), await add(binh, "Đang ẩn", "hidden"), await add(an, "Của An")];
      expect((await repository.findBySameLandlord({ id: current, limit: 6 })).map(({ id }) => id)).toEqual([other]);
      expect(await repository.findBySameLandlord({ id: current, limit: 0 })).toEqual([]);
      expect(await repository.findBySameLandlord({ id: "sai-dinh-dang", limit: 6 })).toEqual([]);
    });

    test("ghim vị trí: chỉ chủ tin, chỉ tin đã duyệt, ghim xong thì tìm được theo trường", async () => {
      const [id, pending] = [await add(an, "Chưa ghim"), await add(an, "Chờ duyệt", "pending")];
      const point = { latitude: 10.7722, longitude: 106.6577 };
      const nearSchool = async () => (await repository.findPublished({ filters: { ...NO_FILTERS, school: "hcmut", radiusKm: 1 }, limit: 2000, offset: 0 })).some((row) => row.id === id);
      const hasLocation = async () => (await own.list(an)).find((row) => row.id === id)!.hasLocation;
      expect([await nearSchool(), await hasLocation()]).toEqual([false, false]);
      expect(await own.setLocation(binh, id, point)).toBe(false);
      expect(await own.setLocation(an, pending, point)).toBe(false);
      expect(await own.setLocation(an, "sai-dinh-dang", point)).toBe(false);
      expect(await hasLocation()).toBe(false);
      expect(await own.setLocation(an, id, point)).toBe(true);
      expect([await nearSchool(), await hasLocation()]).toEqual([true, true]);
      expect(await own.find(an, id)).toMatchObject({ status: "published", detail: point });
    });

    test("nhãn đã xác minh: chỉ tin thật đang hiển thị, đúng bản đã xem, không đổi ngày cập nhật", async () => {
      const reviews = createReviewStore(db);
      const [id, hidden] = [await add(an, "Xác minh"), await add(an, "Đang ẩn", "hidden")];
      const detail = async () => (await own.find(an, id))!.detail;
      const { updatedAt } = await detail();
      const [sample] = await db.select().from(listings).where(and(eq(listings.status, "published"), eq(listings.isSample, true), eq(listings.isVerified, false)));
      expect(await reviews.verify(admin, sample!.id, sample!.updatedAt)).toBe(false);
      expect(await reviews.verify(admin, hidden, (await own.find(an, hidden))!.detail.updatedAt)).toBe(false);
      expect(await reviews.verify(admin, id, new Date(0))).toBe(false);
      expect(await reviews.verify(admin, "sai-dinh-dang", updatedAt)).toBe(false);
      expect((await detail()).isVerified).toBe(false);
      expect(await reviews.verify(admin, id, updatedAt)).toBe(true);
      expect(await detail()).toMatchObject({ isVerified: true, updatedAt });

      expect(await reviews.unverify(admin, sample!.id)).toBe(false);
      expect(await reviews.unverify(admin, "sai-dinh-dang")).toBe(false);
      expect(await reviews.unverify(admin, id)).toBe(true);
      expect(await detail()).toMatchObject({ isVerified: false, updatedAt });

      // Chủ trọ sửa tin thì nhãn giữ nguyên, trừ khi yêu cầu gỡ vì đổi địa chỉ.
      await reviews.verify(admin, id, updatedAt);
      const { title, description, houseRules, roomType, monthlyRent, deposit, areaSqm, bedrooms, maxOccupants, houseNumber, street, ward, legacyArea } = await detail();
      const content = { title, description, houseRules, roomType, monthlyRent, deposit, areaSqm, bedrooms, maxOccupants, houseNumber, street, ward, legacyArea, latitude: null, longitude: null, fees: [], imageKeys: [], amenityCodes: [] };
      expect(await own.update(an, id, content, "published")).toBe(true);
      expect((await detail()).isVerified).toBe(true);
      expect(await own.update(an, id, { ...content, isVerified: false }, "pending")).toBe(true);
      expect((await detail()).isVerified).toBe(false);
    });

    test("admin tìm tin: theo tiêu đề, tên hoặc số điện thoại chủ trọ, không cần dấu, mọi trạng thái, không gồm dữ liệu mẫu", async () => {
      const reviews = createReviewStore(db);
      const [owner] = await db.insert(profiles).values({ fullName: "Đặng Thị Ngọc", phone: "0987654321", role: "landlord" }).returning();
      const ids = [await add(owner!.id, "Phòng ĐẸP 100% có gác", "hidden"), await add(owner!.id, "Căn hộ mini", "rejected")];
      const [loft, mini] = ids as [string, string];
      const search = async (text: string) => (await reviews.search({ text, limit: 50 })).items.map(({ id }) => id).toSorted();
      expect(await search("phong dep")).toEqual([loft]);
      expect(await search("  GÁC   phòng ")).toEqual([loft]);
      expect(await search("Phòng đẹp".normalize("NFD"))).toEqual([loft]);
      expect(await search("dang thi ngoc")).toEqual(ids.toSorted());
      expect(await search("ngọc mini")).toEqual([mini]);
      expect(await search("0987654321")).toEqual(ids.toSorted());
      // Ký tự đặc biệt chỉ là chữ thường, không phải mẫu tìm kiếm.
      expect(await search("100%")).toEqual([loft]);
      expect(await search("%ngoc_")).toEqual([]);
      expect(await search("khong co tin nay")).toEqual([]);
      expect((await reviews.search({ text: "ngoc", status: "hidden", limit: 50 })).items.map(({ id }) => id)).toEqual([loft]);
      expect(await reviews.search({ text: "ngoc", status: "rented", limit: 50 })).toEqual({ items: [], total: 0 });
      const all = await reviews.search({ text: "", limit: 1 });
      expect(all.items).toHaveLength(1);
      expect(all.total).toBe(await db.$count(listings, eq(listings.isSample, false)));

      expect(await reviews.find(loft)).toMatchObject({ status: "hidden", rejectionReason: null, detail: { title: "Phòng ĐẸP 100% có gác" } });
      const [sample] = await db.select().from(listings).where(eq(listings.isSample, true)).limit(1);
      expect(await reviews.find(sample!.id)).toBeNull();
      expect(await reviews.find("sai-dinh-dang")).toBeNull();
    });

    test("giá các tin tương tự: đúng loại phòng, diện tích, chỉ tin đang hiển thị, không gồm chính tin đó", async () => {
      const reviews = createReviewStore(db);
      const id = await add(an, "So giá");
      const { ward, city } = await reviews.comparableRents({ exceptId: id, roomType: "room", ward: "Phường Diên Hồng", minArea: 14, maxArea: 26 });
      const rows = (await db.select().from(listings)).filter((row) => row.status === "published" && row.roomType === "room" && row.id !== id && row.areaSqm >= 14 && row.areaSqm <= 26);
      const expected = (items: typeof rows) => {
        const rents = items.map(({ monthlyRent }) => monthlyRent).toSorted((a, b) => a - b);
        const middle = (rents.length - 1) / 2;
        return { total: rents.length, samples: items.filter(({ isSample }) => isSample).length, median: (rents[Math.floor(middle)]! + rents[Math.ceil(middle)]!) / 2 };
      };
      expect(city).toEqual(expected(rows));
      expect(ward).toEqual(expected(rows.filter((row) => row.ward === "Phường Diên Hồng")));
      expect(city.total).toBeGreaterThan(ward.total);
      expect((await reviews.comparableRents({ exceptId: id, roomType: "room", ward: "Phường không có", minArea: 14, maxArea: 26 })).ward).toEqual({ total: 0, samples: 0, median: 0 });
    });

    test("nhật ký: chỉ ghi thao tác thành công, vẫn còn khi tin đã sửa hoặc đã xóa", async () => {
      const reviews = createReviewStore(db);
      const [id, other] = [await add(an, "Có nhật ký", "pending"), await add(an, "Tin khác", "pending")];
      const seen = async (listing: string) => (await own.find(an, listing))!.detail.updatedAt;
      const log = async () => (await reviews.listActions({ listingId: id, limit: 10 })).map(({ action, listingTitle, adminName, note }) => [action, listingTitle, adminName, note]);
      expect(await reviews.approve(admin, id, new Date(0))).toBe(false);
      expect(await reviews.unverify(admin, id)).toBe(false);
      expect(await log()).toEqual([]);
      expect(await reviews.reject(admin, other, await seen(other), "Ảnh mờ")).toBe(true);
      expect(await reviews.approve(admin, id, await seen(id))).toBe(true);
      expect(await reviews.verify(admin, id, await seen(id))).toBe(true);
      // Đã có nhãn thì bấm lần nữa không ghi thêm dòng.
      expect(await reviews.verify(admin, id, await seen(id))).toBe(false);
      await db.update(listings).set({ title: "Tiêu đề mới" }).where(eq(listings.id, id));
      expect(await reviews.unverify(admin, id)).toBe(true);
      expect(await log()).toEqual([["unverify", "Tiêu đề mới", "Quản trị", ""], ["verify", "Có nhật ký", "Quản trị", ""], ["approve", "Có nhật ký", "Quản trị", ""]]);
      await own.remove(an, other);
      const all = await reviews.listActions({ limit: 4 });
      expect(all[3]).toMatchObject({ action: "reject", listingId: null, listingTitle: "Tin khác", note: "Ảnh mờ" });
      expect((await reviews.listActions({ limit: 2, offset: 1 })).map((entry) => entry.id)).toEqual(all.slice(1, 3).map((entry) => entry.id));
      expect(await reviews.listActions({ listingId: "sai-dinh-dang", limit: 10 })).toEqual([]);
      // Ghi nhật ký lỗi thì tin cũng không đổi.
      await expect(reviews.unverify("00000000-0000-4000-8000-000000000000", id)).resolves.toBe(false);
      await expect(reviews.verify("00000000-0000-4000-8000-000000000000", id, await seen(id))).rejects.toThrow();
      expect((await own.find(an, id))!.detail.isVerified).toBe(false);
    });

    test("số liệu tổng quan: đếm đúng từng trạng thái, không gồm dữ liệu mẫu", async () => {
      const reviews = createReviewStore(db);
      const before = await reviews.overview();
      const [waiting] = [await add(an, "Chờ lâu nhất", "pending"), await add(an, "Chờ sau", "pending"), await add(an, "Đã ẩn", "hidden")];
      const shown = await add(an, "Đang hiển thị");
      await db.update(listings).set({ isVerified: true, latitude: 10.77, longitude: 106.65 }).where(eq(listings.id, shown));
      await add(an, "Chưa có vị trí");
      const since = new Date("2020-01-02T03:04:05Z");
      await db.update(listings).set({ updatedAt: since }).where(eq(listings.id, waiting));
      const after = await reviews.overview();
      expect(after.byStatus).toEqual({ ...before.byStatus, pending: before.byStatus.pending + 2, hidden: before.byStatus.hidden + 1, published: before.byStatus.published + 2 });
      expect(Object.values(after.byStatus).reduce((sum, total) => sum + total)).toBe(await db.$count(listings, eq(listings.isSample, false)));
      expect(after.published).toEqual({ verified: before.published.verified + 1, withoutLocation: before.published.withoutLocation + 1 });
      expect(after.waitingSince).toEqual(since);
      expect(after.people.landlords).toBe(await db.$count(profiles, and(eq(profiles.isSample, false), eq(profiles.role, "landlord"))));
      await db.delete(listings).where(and(eq(listings.isSample, false), eq(listings.status, "pending")));
      expect((await reviews.overview()).waitingSince).toBeNull();
    });

    test("lưu tin: chỉ tin đang hiển thị, đúng người lưu, có giới hạn", async () => {
      const favorites = createFavoriteStore(db);
      const idsOf = async (profileId: string) => (await favorites.list(profileId)).map(({ id }) => id);
      const [first, second, hidden] = [await add(an, "Lưu một"), await add(an, "Lưu hai"), await add(an, "Đang ẩn", "hidden")];
      expect(await favorites.add(binh, first, 2)).toBe("saved");
      expect(await favorites.add(binh, hidden, 2)).toBe("not_found");
      expect(await favorites.add(binh, "sai-dinh-dang", 2)).toBe("not_found");
      // Bấm hai lần cùng lúc vẫn chỉ có một dòng.
      expect(await Promise.all([favorites.add(binh, second, 5), favorites.add(binh, second, 5)])).toEqual(["saved", "saved"]);
      expect(await idsOf(binh)).toEqual([second, first]);
      expect(await idsOf(an)).toEqual([]);
      expect(await favorites.add(binh, await add(an, "Lưu ba"), 2)).toBe("too_many");
      expect(await favorites.add(binh, first, 2)).toBe("saved");
      expect(await idsOf(binh)).toHaveLength(2);
      await db.update(listings).set({ status: "rented" }).where(eq(listings.id, first));
      expect(await favorites.list(binh)).toMatchObject([{ id: second, status: "published" }, { id: first, status: "rented", title: "Lưu một" }]);
      expect(await favorites.list(an)).toEqual([]);
      // An bỏ lưu thì danh sách của Bình không đổi.
      await favorites.remove(an, first);
      await favorites.remove(binh, "sai-dinh-dang");
      expect(await idsOf(binh)).toEqual([second, first]);
      await favorites.remove(binh, first);
      await favorites.remove(binh, first);
      expect(await idsOf(binh)).toEqual([second]);
    });

    test("ghi chú riêng: người khác không đọc, không ghi được, mất khi bỏ lưu", async () => {
      const favorites = createFavoriteStore(db);
      const people = await db.insert(profiles).values(["Người lưu", "Người khác"].map((fullName) => ({ fullName }))).returning();
      const [me, other] = people.map(({ id }) => id) as [string, string];
      const id = await add(an, "Có ghi chú");
      const notes = async (profileId: string) => (await favorites.list(profileId)).map(({ note }) => note);
      expect(await favorites.setNote(me, id, "Chưa lưu tin")).toBe(false);
      await favorites.add(me, id, 9);
      await favorites.add(other, id, 9);
      expect(await favorites.setNote(me, id, "Hẹn xem thứ bảy")).toBe(true);
      expect(await favorites.setNote(me, "sai-dinh-dang", "x")).toBe(false);
      expect([await notes(me), await notes(other)]).toEqual([["Hẹn xem thứ bảy"], [""]]);
      expect(await favorites.setNote(other, id, "Của người khác")).toBe(true);
      expect(await notes(me)).toEqual(["Hẹn xem thứ bảy"]);
      await favorites.remove(me, id);
      await favorites.add(me, id, 9);
      expect(await notes(me)).toEqual([""]);
    });

    test("bộ lọc đã lưu: không trùng, có giới hạn, chỉ xóa được của mình", async () => {
      const store = createSavedFilterStore(db);
      const people = await db.insert(profiles).values(["Người lưu", "Người khác"].map((fullName) => ({ fullName }))).returning();
      const [me, other] = people.map(({ id }) => id) as [string, string];
      const names = async (profileId: string) => (await store.list(profileId)).map(({ name }) => name);
      expect(await Promise.all([1, 2].map(() => store.add(me, { name: "2 PN", query: "pn=2" }, 2)))).toEqual(["saved", "saved"]);
      expect(await store.add(me, { name: "3 PN", query: "pn=3" }, 2)).toBe("saved");
      expect(await store.add(me, { name: "1 PN", query: "pn=1" }, 2)).toBe("too_many");
      expect(await store.add(me, { name: "2 PN", query: "pn=2" }, 2)).toBe("saved");
      expect(await store.add(other, { name: "Của người khác", query: "pn=2" }, 2)).toBe("saved");
      expect(await names(me)).toEqual(["3 PN", "2 PN"]);
      const [latest] = await store.list(me);
      await store.remove(other, latest!.id);
      await store.remove(me, "sai-dinh-dang");
      expect(await names(me)).toHaveLength(2);
      await store.remove(me, latest!.id);
      expect([await names(me), await names(other)]).toEqual([["2 PN"], ["Của người khác"]]);
    });

    test("báo tin đã lưu đổi giá hoặc hết phòng, xem rồi thì thôi", async () => {
      const favorites = createFavoriteStore(db);
      const people = await db.insert(profiles).values(["Người lưu", "Người khác"].map((fullName) => ({ fullName }))).returning();
      const [me, other] = people.map(({ id }) => id) as [string, string];
      const [cheaper, gone, waiting] = [await add(an, "Giảm giá"), await add(an, "Hết phòng"), await add(an, "Chờ duyệt")] as const;
      for (const id of [cheaper, gone, waiting]) await favorites.add(me, id, 9);
      await favorites.add(other, cheaper, 9);
      const news = async (profileId: string) => Object.fromEntries((await favorites.list(profileId)).flatMap((item) => (changeOf(item) ? [[item.title, changeOf(item)]] : [])));
      expect(await news(me)).toEqual({});
      await db.update(listings).set({ monthlyRent: 2_500_000 }).where(eq(listings.id, cheaper));
      await db.update(listings).set({ status: "rented" }).where(eq(listings.id, gone));
      await db.update(listings).set({ status: "pending", monthlyRent: 9_000_000 }).where(eq(listings.id, waiting));
      expect(await news(me)).toEqual({ "Giảm giá": { kind: "rent", before: 3_000_000 }, "Hết phòng": { kind: "rented" } });
      await favorites.markSeen(me);
      expect(await news(me)).toEqual({});
      expect(await news(other)).toEqual({ "Giảm giá": { kind: "rent", before: 3_000_000 } });
      // Tin chờ duyệt lúc bấm "Đã xem" thì duyệt xong vẫn được báo giá mới.
      await db.update(listings).set({ status: "published" }).where(eq(listings.ownerId, an));
      expect(await news(me)).toEqual({ "Hết phòng": { kind: "available" }, "Chờ duyệt": { kind: "rent", before: 3_000_000 } });
    });

    test("báo cáo tin: chỉ tin thật đang hiển thị của người khác, xóa tin vẫn còn báo cáo", async () => {
      const store = createReportStore(db);
      const [id, hidden] = [await add(an, "Bị báo cáo"), await add(an, "Đang ẩn", "hidden")];
      const [sample] = await db.select().from(listings).where(and(eq(listings.status, "published"), eq(listings.isSample, true)));
      const report = { reason: "scam" as const, details: "Đòi cọc trước" };
      expect(await store.add(an, id, report)).toBe("own_listing");
      for (const other of [hidden, sample!.id, "sai-dinh-dang"]) expect(await store.add(binh, other, report)).toBe("not_found");
      expect(await db.$count(reports)).toBe(0);
      expect((await Promise.all([store.add(binh, id, report), store.add(binh, id, { ...report, reason: "fake_photos" })])).toSorted()).toEqual(["duplicate", "sent"]);
      await db.delete(reports);
      // Người khác vẫn báo cáo được. Báo cáo cũ xử lý xong thì báo cáo lại được.
      const [third] = await db.insert(profiles).values({ fullName: "Người khác" }).returning();
      expect(await store.add(third!.id, id, report)).toBe("sent");
      await db.update(reports).set({ status: "dismissed" });
      expect(await store.add(third!.id, id, report)).toBe("sent");
      await db.delete(reports);
      expect(await store.add(binh, id, report)).toBe("sent");
      const mine = () => store.listByReporter(binh, 10);
      expect(await mine()).toMatchObject([{ listingId: id, listingTitle: "Bị báo cáo", ...report, status: "open" }]);
      expect(await store.listByReporter(an, 10)).toEqual([]);
      // Tin đã sửa hoặc đã ẩn: giữ tiêu đề lúc báo cáo, không dẫn tới trang không mở được.
      await db.update(listings).set({ status: "hidden", title: "Tiêu đề mới" }).where(eq(listings.id, id));
      expect(await mine()).toMatchObject([{ listingId: null, listingTitle: "Bị báo cáo" }]);
      await own.remove(an, id);
      expect(await mine()).toHaveLength(1);
      expect(await db.select().from(reports)).toMatchObject([{ listingId: null, listingTitle: "Bị báo cáo", reporterId: binh, reason: "scam", details: "Đòi cọc trước", status: "open" }]);
      await db.delete(reports);
    });

    test("xóa tin: chỉ chủ tin, trả về ảnh để dọn tệp", async () => {
      const id = await add(an, "Sắp xóa");
      await db.insert(listingImages).values([0, 1].map((position) => ({ listingId: id, position, storageKey: `anh-${position}` })));
      expect(await own.remove(binh, id)).toEqual([]);
      expect(await own.remove(an, "sai-dinh-dang")).toEqual([]);
      expect(await own.find(an, id)).not.toBeNull();
      expect((await own.remove(an, id)).toSorted()).toEqual(["anh-0", "anh-1"]);
      expect(await own.find(an, id)).toBeNull();
      expect(await db.$count(listingImages, eq(listingImages.listingId, id))).toBe(0);
    });
  });

  describe("xử lý vi phạm", () => {
    const own = createOwnListingStore(db);
    const store = createReportStore(db);
    const scam = { reason: "scam" as const, details: "Đòi cọc trước" };
    let an: string, binh: string, chi: string;
    const add = async (title: string, status: ListingStatus = "published", ownerId = an) => {
      const [row] = await db.insert(listings).values({
        ownerId, title, status, description: "Mô tả", roomType: "room", monthlyRent: 3_000_000, areaSqm: 20, maxOccupants: 2, street: "Lý Thường Kiệt", ward: "Phường Diên Hồng", legacyArea: "",
      }).returning();
      return row!.id;
    };
    beforeAll(async () => {
      const people = await db.insert(profiles).values([
        { fullName: "An", role: "landlord" as const, email: "an@example.com" }, { fullName: "Bình", email: "binh@example.com" }, { fullName: "Chi", email: "chi@example.com" },
      ]).returning();
      [an, binh, chi] = people.map(({ id }) => id) as [string, string, string];
      await addAdmin();
    });
    beforeEach(() => db.delete(reports));
    afterAll(async () => {
      await db.delete(reports);
      await db.delete(profiles).where(eq(profiles.isSample, false));
    });

    test("danh sách báo cáo: đúng trạng thái, cũ nhất trước, còn đọc được khi tin ẩn, tin xóa hoặc người gửi xóa tài khoản", async () => {
      const [first, second] = [await add("Tin một"), await add("Tin hai")];
      const [guest] = await db.insert(profiles).values({ fullName: "Khách" }).returning();
      await store.add(binh, first, scam);
      await store.add(guest!.id, second, { reason: "other", details: "Sai địa chỉ" });
      await db.update(listings).set({ status: "hidden" }).where(eq(listings.id, first));
      const { items, total } = await store.list({ status: "open", limit: 1 });
      expect(total).toBe(2);
      expect(items).toMatchObject([{ listingId: first, listingTitle: "Tin một", listingStatus: "hidden", landlordName: "An", reporterName: "Bình", ...scam }]);
      await own.remove(an, second);
      await db.delete(profiles).where(eq(profiles.id, guest!.id));
      expect((await store.list({ status: "open", limit: 9 })).items[1]).toMatchObject({ listingId: null, listingTitle: "Tin hai", listingStatus: null, landlordName: null, reporterName: null, details: "Sai địa chỉ" });
      expect(await store.list({ status: "resolved", limit: 9 })).toEqual({ items: [], total: 0 });
    });

    test("đóng báo cáo: chỉ các báo cáo đã đọc, mỗi tin một dòng nhật ký, người gửi thấy kết quả", async () => {
      const id = await add("Nhiều báo cáo");
      await store.add(binh, id, scam);
      await store.add(chi, id, scam);
      const seen = (await store.list({ status: "open", limit: 9 })).items.map((report) => report.id);
      const [guest] = await db.insert(profiles).values({ fullName: "Đến sau" }).returning();
      await store.add(guest!.id, id, scam);
      expect(await store.close(admin, ["sai-dinh-dang"], "resolved", "")).toBe(0);
      const results = await Promise.all([store.close(admin, seen, "resolved", "Đã ẩn tin"), store.close(admin, seen, "dismissed", "")]);
      expect(results.toSorted()).toEqual([0, 2]);
      expect((await store.list({ status: "open", limit: 9 })).items).toMatchObject([{ reporterName: "Đến sau", handledAt: null }]);
      const action = results[0] === 2 ? { action: "resolve_reports", note: "Đã ẩn tin" } : { action: "dismiss_reports", note: "" };
      expect(await createReviewStore(db).listActions({ listingId: id, limit: 9 })).toMatchObject([{ ...action, listingTitle: "Nhiều báo cáo", adminName: "Quản trị" }]);
      const status = results[0] === 2 ? "resolved" : "dismissed";
      expect((await store.list({ status, limit: 9 })).items).toMatchObject([{ note: action.note, handlerName: "Quản trị", handledAt: expect.any(Date) }, { handlerName: "Quản trị" }]);
      expect(await store.listByReporter(binh, 9)).toMatchObject([{ status, note: action.note }]);
    });

    test("ẩn tin vi phạm: người thuê không thấy, chủ trọ đọc được lý do nhưng không tự đưa lên lại được", async () => {
      const reviews = createReviewStore(db);
      const [id, pending, rejected] = [await add("Vi phạm"), await add("Chờ duyệt", "pending"), await add("Bị từ chối", "rejected")];
      const [sample] = await db.select().from(listings).where(and(eq(listings.status, "published"), eq(listings.isSample, true)));
      for (const other of [pending, rejected, sample!.id, "sai-dinh-dang"]) expect(await reviews.block(admin, other, "Ảnh giả")).toBe(false);
      const { updatedAt } = (await own.find(an, id))!.detail;
      expect(await reviews.block(admin, id, "Ảnh giả")).toBe(true);
      expect(await reviews.block(admin, id, "Lần hai")).toBe(false);
      expect(await repository.findPublishedById(id)).toBeNull();
      expect(await own.find(an, id)).toMatchObject({ status: "blocked", blockedReason: "Ảnh giả", detail: { updatedAt } });
      expect(await reviews.find(id)).toMatchObject({ status: "blocked", blockedReason: "Ảnh giả" });
      expect(await store.add(binh, id, scam)).toBe("not_found");
      // Mọi đường của chủ trọ đều bị chặn ngay trong câu lệnh, không chỉ ở giao diện.
      const { title, description, houseRules, roomType, monthlyRent, deposit, areaSqm, bedrooms, maxOccupants, houseNumber, street, ward, legacyArea } = (await own.find(an, id))!.detail;
      const content = { title, description, houseRules, roomType, monthlyRent, deposit, areaSqm, bedrooms, maxOccupants, houseNumber, street, ward, legacyArea, latitude: null, longitude: null, fees: [], imageKeys: [], amenityCodes: [] };
      for (const status of ["pending", "published", "hidden"] as const) expect(await own.update(an, id, content, status)).toBe(false);
      for (const { from, to } of Object.values(STATUS_CHANGES)) expect(await own.changeStatus(an, id, from, to)).toBe(false);
      expect(await own.setLocation(an, id, { latitude: 10.7, longitude: 106.6 })).toBe(false);
      expect((await own.find(an, id))!.status).toBe("blocked");
      expect(await reviews.listActions({ listingId: id, limit: 9 })).toMatchObject([{ action: "block", note: "Ảnh giả" }]);
      expect((await reviews.overview()).byStatus.blocked).toBe(1);
    });

    test.each(["published", "hidden", "rented"] as const)("khôi phục tin bị ẩn nhầm về đúng trạng thái cũ: %s", async (status) => {
      const reviews = createReviewStore(db);
      const id = await add("Ẩn nhầm", status);
      expect(await reviews.unblock(admin, id)).toBe(false);
      await reviews.block(admin, id, "Nhầm");
      expect(await reviews.unblock(admin, "sai-dinh-dang")).toBe(false);
      expect((await Promise.all([reviews.unblock(admin, id), reviews.unblock(admin, id)])).toSorted()).toEqual([false, true]);
      expect(await own.find(an, id)).toMatchObject({ status, blockedReason: null });
      expect((await repository.findPublishedById(id)) !== null).toBe(status === "published");
      expect((await reviews.listActions({ listingId: id, limit: 9 })).map(({ action }) => action)).toEqual(["unblock", "block"]);
    });

    test("danh sách người dùng: tìm theo tên, email, số điện thoại, không gồm chủ trọ mẫu", async () => {
      const members = createMemberStore(db);
      const [dung] = await db.insert(profiles).values({ fullName: "Đỗ Dũng", email: "dung@example.com", phone: "0911222333", role: "landlord" }).returning();
      await add("Một", "published", dung!.id);
      await add("Hai", "rejected", dung!.id);
      for (const text of ["do dung", "DUNG@example", "0911222333"]) {
        expect(await members.search({ text, limit: 9 })).toMatchObject({ total: 1, items: [{ id: dung!.id, fullName: "Đỗ Dũng", email: "dung@example.com", role: "landlord", listingCount: 2 }] });
      }
      expect((await members.search({ text: "do dung", role: "renter", limit: 9 })).total).toBe(0);
      expect((await members.search({ text: "", id: binh, limit: 9 })).items).toMatchObject([{ fullName: "Bình", listingCount: 0 }]);
      expect(await members.search({ text: "", id: "sai-dinh-dang", limit: 9 })).toEqual({ items: [], total: 0 });
      const all = await members.search({ text: "", limit: 1 });
      expect(all.items).toHaveLength(1);
      expect(all.total).toBe(await db.$count(profiles, eq(profiles.isSample, false)));
    });

    /** Chủ trọ mới có tài khoản đăng nhập và một tin đang hiển thị. */
    async function newLandlord(email: string) {
      const gateway = createAccountGateway(db, "khoa-chi-dung-cho-test-0123456789-abcdef");
      const open = (password = "mat-khau-dai") => gateway.open(email, password);
      await gateway.register({ fullName: "Chủ trọ", email, password: "mat-khau-dai", role: "landlord" });
      const { token } = (await open())!;
      const { id } = (await gateway.findUser(token))!;
      return { id, open, listing: await add("Của người bị khóa", "published", id), isSignedIn: async () => (await gateway.findUser(token)) !== null };
    }

    test("khóa tài khoản: đăng xuất mọi nơi, không đăng nhập lại được, tin không hiện, không đụng người khác", async () => {
      const members = createMemberStore(db);
      const reviews = createReviewStore(db);
      const [bad, good] = [await newLandlord("bi-khoa@example.com"), await newLandlord("khong-sao@example.com")];
      const [sampleOwner] = await db.select().from(profiles).where(eq(profiles.isSample, true)).limit(1);
      for (const id of [admin, sampleOwner!.id, "sai-dinh-dang"]) expect(await members.lock(admin, id, "Thử")).toBe(false);
      const total = await repository.countPublished(NO_FILTERS);
      expect((await Promise.all([members.lock(admin, bad.id, "Lừa cọc"), members.lock(admin, bad.id, "Lừa cọc")])).toSorted()).toEqual([false, true]);

      expect([await bad.isSignedIn(), await good.isSignedIn()]).toEqual([false, true]);
      const before = await db.$count(sessions);
      await expect(bad.open()).rejects.toThrow(AccountLockedError);
      expect(await bad.open("sai-mat-khau")).toBeNull();
      expect(await db.$count(sessions)).toBe(before);
      // Phiên mở đúng lúc đang khóa cũng không dùng được.
      await db.insert(sessions).values({ userId: bad.id, token: "phien-lot", expiresAt: new Date(Date.now() + 60_000) });
      expect(await createAccountGateway(db, "khoa-chi-dung-cho-test-0123456789-abcdef").findUser("phien-lot")).toBeNull();

      // Tin biến mất khỏi mọi chỗ người thuê nhìn thấy, nhưng trạng thái giữ nguyên.
      expect(await repository.countPublished(NO_FILTERS)).toBe(total - 1);
      expect(await repository.findPublishedById(bad.listing)).toBeNull();
      expect(await repository.findPublishedByIds([bad.listing, good.listing])).toMatchObject([{ id: good.listing }]);
      expect(await createFavoriteStore(db).add(binh, bad.listing, 9)).toBe("not_found");
      expect(await store.add(binh, bad.listing, scam)).toBe("not_found");
      await createViewCounter(db).add(bad.listing, null);
      expect((await own.list(bad.id))[0]).toMatchObject({ status: "published", viewCount: 0 });
      expect(await reviews.find(bad.listing)).toMatchObject({ status: "published", ownerId: bad.id, isOwnerLocked: true });
      expect(await reviews.find(good.listing)).toMatchObject({ isOwnerLocked: false });
      expect((await members.search({ text: "", onlyLocked: true, limit: 9 })).items).toMatchObject([{ id: bad.id, lockReason: "Lừa cọc", lockedAt: expect.any(Date) }]);
      expect((await reviews.listActions({ limit: 1 }))[0]).toMatchObject({ action: "lock", memberId: bad.id, memberName: "Chủ trọ", listingId: null, listingTitle: null, note: "Lừa cọc" });
    });

    test("trang cho công cụ tìm kiếm: chỉ tin thật đang hiển thị, không gồm tin của người bị khóa", async () => {
      const locked = await newLandlord("khong-len-sitemap@example.com");
      await createMemberStore(db).lock(admin, locked.id, "Thử");
      const [shown, hidden] = [await add("Lên sitemap"), await add("Đang ẩn", "hidden")];
      const found = await repository.findIndexable(1000);
      const ids = found.map(({ id }) => id);
      expect(found.find(({ id }) => id === shown)).toEqual({ id: shown, ward: "Phường Diên Hồng", latitude: null, longitude: null, updatedAt: expect.any(Date) });
      expect(ids).not.toContain(hidden);
      expect(ids).not.toContain(locked.listing);
      const samples = await db.select({ id: listings.id }).from(listings).where(eq(listings.isSample, true));
      expect(samples.filter(({ id }) => ids.includes(id))).toEqual([]);
      expect(await repository.findIndexable(1)).toHaveLength(1);
    });

    test("mở khóa: đăng nhập lại được, tin hiện lại, chỉ đúng người đó", async () => {
      const members = createMemberStore(db);
      const [an2, other] = [await newLandlord("mo-khoa@example.com"), await newLandlord("van-khoa@example.com")];
      expect(await members.unlock(admin, an2.id)).toBe(false);
      for (const { id } of [an2, other]) await members.lock(admin, id, "Nhầm");
      expect(await members.unlock(admin, "sai-dinh-dang")).toBe(false);
      expect(await members.unlock(admin, an2.id)).toBe(true);
      expect(await an2.open()).not.toBeNull();
      await expect(other.open()).rejects.toThrow(AccountLockedError);
      expect((await repository.findPublishedByIds([an2.listing, other.listing])).map(({ id }) => id)).toEqual([an2.listing]);
      expect((await members.search({ text: "", id: an2.id, limit: 1 })).items).toMatchObject([{ lockedAt: null, lockReason: null }]);
      expect((await createReviewStore(db).listActions({ limit: 1 }))[0]).toMatchObject({ action: "unlock", memberId: an2.id });
    });

    test("thống kê theo tuần: tuần từ thứ hai theo giờ Việt Nam, đủ cả tuần trống, không gồm dữ liệu mẫu", async () => {
      const reviews = createReviewStore(db);
      // 9/3/2026 là thứ hai. 17:00 giờ UTC chủ nhật là 0 giờ thứ hai ở Việt Nam.
      const [sunday, monday, now] = [new Date("2026-03-08T16:59:59Z"), new Date("2026-03-08T17:00:00Z"), new Date("2026-03-11T05:00:00Z")];
      const [first, second] = [await add("Chủ nhật"), await add("Thứ hai")];
      await db.update(listings).set({ createdAt: sunday }).where(eq(listings.id, first));
      await db.update(listings).set({ createdAt: monday }).where(eq(listings.id, second));
      await db.update(listings).set({ createdAt: monday }).where(and(eq(listings.isSample, true), eq(listings.status, "rented")));
      await store.add(binh, first, scam);
      await store.add(chi, first, scam);
      await db.update(reports).set({ createdAt: monday });
      const log = (action: "approve" | "reject" | "block" | "verify", createdAt: Date) => ({ adminId: admin, action, listingTitle: "Tin", createdAt });
      await db.insert(adminActions).values([log("approve", sunday), log("approve", monday), log("approve", monday), log("reject", sunday), log("block", monday), log("verify", monday)]);
      expect(await reviews.weeklyStats({ weeks: 3, now })).toEqual([
        { monday: "2026-03-09", submitted: 1, approved: 2, rejected: 0, blocked: 1, reported: 2 },
        { monday: "2026-03-02", submitted: 1, approved: 1, rejected: 1, blocked: 0, reported: 0 },
        { monday: "2026-02-23", submitted: 0, approved: 0, rejected: 0, blocked: 0, reported: 0 },
      ]);
    });

    test("thư báo chủ trọ: đúng chủ tin, không gửi khi chưa xác nhận email, đang bị khóa hoặc là tin mẫu", async () => {
      const reviews = createReviewStore(db);
      const owner = await newLandlord("nhan-thu@example.com");
      expect(await reviews.findOwnerContact(owner.listing)).toBeNull();
      await db.update(profiles).set({ emailVerified: true }).where(eq(profiles.id, owner.id));
      expect(await reviews.findOwnerContact(owner.listing)).toEqual({ email: "nhan-thu@example.com", fullName: "Chủ trọ", title: "Của người bị khóa" });
      await createMemberStore(db).lock(admin, owner.id, "Thử");
      expect(await reviews.findOwnerContact(owner.listing)).toBeNull();
      const [sample] = await db.select().from(listings).where(eq(listings.isSample, true)).limit(1);
      for (const id of [sample!.id, "sai-dinh-dang"]) expect(await reviews.findOwnerContact(id)).toBeNull();
    });
  });

  test("tình trạng: báo khi cơ sở dữ liệu thiếu migration mà code cần", async () => {
    await pingDatabase(db);
    await checkMigrations(db);
    await expect(checkMigrations(db, [{ when: 1, tag: "0000_cu" }, { when: 9e15, tag: "9999_moi" }])).rejects.toThrow("Thiếu 1 migration, từ 9999");
  });

  test("kiểm tra bản khôi phục: đọc được tin thì đạt, trống thì báo rõ bảng nào", async () => {
    // Hủy giao dịch ở cuối để không ảnh hưởng các test khác.
    await expect(db.transaction(async (tx) => {
      const copy = tx as unknown as typeof db;
      const [person] = await tx.select({ id: profiles.id }).from(profiles).limit(1);
      await tx.insert(accounts).values({ userId: person!.id, accountId: person!.id, providerId: "credential" });
      expect((await checkRestoredCopy(copy, createSchoolDirectory())).listings).toBeGreaterThan(0);
      await tx.delete(accounts);
      await checkRestoredCopy(copy, createSchoolDirectory());
    })).rejects.toThrow("bảng: accounts");
  });

  test("lỗi hệ thống: gom lỗi giống nhau kể cả khi xảy ra cùng lúc, tự dọn lỗi cũ", async () => {
    const log = createErrorLog(db);
    const report = { source: "server" as const, task: "Gửi duyệt", message: "Error: hỏng" };
    await log.add("cu", report);
    await db.update(errorGroups).set({ lastAt: sql`now() - interval '31 days'` });
    await Promise.all([1, 2, 3].map(() => log.add("a", report)));
    await log.add("b", { ...report, source: "browser" });
    const { items, total } = await log.list(1);
    expect([items.map(({ key }) => key), total]).toEqual([["b"], 2]);
    expect((await log.list(9)).items[1]).toMatchObject({ key: "a", total: 3, ...report });
    expect([await log.remove("a"), await log.remove("a")]).toEqual([true, false]);
    await db.delete(errorGroups);
  });

  describe("giới hạn số lần thử", () => {
    const limiter = createRateLimiter(db);
    const rule = { max: 3, minutes: 15 };
    const ago = (minutes: number) => sql`now() - make_interval(mins => ${minutes}::int)`;
    afterAll(() => db.delete(rateLimits));

    test("gửi cùng lúc vẫn chỉ được đúng số lần cho phép", async () => {
      const results = await Promise.all(Array.from({ length: 10 }, () => limiter.take("cung-luc", rule)));
      expect(results.filter((r) => r === null)).toHaveLength(3);
      expect(await limiter.take("nguoi-khac", rule)).toBeNull();
    });

    test("thử tiếp khi bị khóa không kéo dài thời gian khóa", async () => {
      for (let i = 0; i < 3; i++) expect(await limiter.take("khoa", rule)).toBeNull();
      await db.update(rateLimits).set({ lastAt: ago(10) }).where(eq(rateLimits.key, "khoa"));
      const first = await limiter.take("khoa", rule);
      expect((first!.getTime() - Date.now()) / 60_000).toBeCloseTo(5, 0);
      expect(await limiter.take("khoa", rule)).toEqual(first);
    });

    test("hết giờ khóa hoặc nhập đúng thì đếm lại từ đầu", async () => {
      await db.update(rateLimits).set({ lastAt: ago(16) }).where(eq(rateLimits.key, "khoa"));
      for (let i = 0; i < 3; i++) expect(await limiter.take("khoa", rule)).toBeNull();
      expect(await limiter.take("khoa", rule)).not.toBeNull();
      await limiter.clear("khoa");
      expect(await limiter.take("khoa", rule)).toBeNull();
    });
  });

  test("xóa dữ liệu mẫu không đụng dữ liệu thật", async () => {
    const [real] = await db.insert(profiles).values({ fullName: "Người dùng thật" }).returning();
    await db.transaction((tx) => clearSampleData(tx));
    expect(await db.$count(listings)).toBe(0);
    expect(await db.$count(profiles, eq(profiles.id, real!.id))).toBe(1);
    await db.delete(profiles).where(eq(profiles.id, real!.id));
  });
});
