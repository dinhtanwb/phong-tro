import { expect, test } from "vitest";
import { getFilterOptions } from "@/core/listings/get-filter-options";
import { getListingDetail } from "@/core/listings/get-listing-detail";
import { getListingsByIds } from "@/core/listings/get-listings-by-ids";
import { getListingMap, MAP_LIMIT } from "@/core/listings/get-listing-map";
import { getListingPage, parsePage } from "@/core/listings/get-listing-page";
import { getNearbySchools } from "@/core/listings/get-nearby-schools";
import { NO_FILTERS, parseFilters, toQuery, withoutGroup, withSchool, type ListingFilters } from "@/core/listings/listing-filters";
import { toCardData } from "@/core/listings/listing-card-data";
import type { ListingRepository, SchoolDirectory, StreetDirectory } from "@/core/listings/ports";
import type { School } from "@/core/listings/types";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { createImageUrls } from "@/infrastructure/storage/image-urls";
import { school } from "./fake-schools";

const base = {
  id: "1", title: "Phòng", roomType: "room" as const, monthlyRent: 3_000_000, areaSqm: 20, bedrooms: 1,
  street: "Đường A", ward: "Phường B", legacyArea: "Quận C", isVerified: false, createdAt: new Date(0), distanceKm: null, latitude: 10.77, longitude: 106.66,
};
const images = createImageUrls("https://cdn.example.com/");

const directory = (schools: School[]): SchoolDirectory => ({ all: () => schools, find: (code) => schools.find((s) => s.code === code) ?? null });
const noSchools = directory([]);
const noStreets: StreetDirectory = { inWard: () => [] };

// Core chạy được với kho dữ liệu giả, tức là không phụ thuộc cơ sở dữ liệu nào.
const fakeListings = (overrides: Partial<ListingRepository>): ListingRepository => ({
  countPublished: async () => 0,
  findPublished: async () => [],
  findPublishedById: async () => null,
  countPublishedByStreet: async () => [],
  findSimilar: async () => [],
  findBySameLandlord: async () => [],
  findPublishedByIds: async () => [],
  findAmenities: async () => [],
  ...overrides,
});

test("ghép URL ảnh từ khóa ảnh", async () => {
  const listings = fakeListings({
    findPublished: async () => [
      { ...base, coverImageKey: "a/b c.jpg" },
      { ...base, id: "2", coverImageKey: null },
    ],
  });
  const result = await getListingPage({ listings, images }, { page: 1, filters: NO_FILTERS });
  expect(result.items.map((i) => i.coverImageUrl)).toEqual(["https://cdn.example.com/a/b%20c.jpg", null]);
});

test("không có baseUrl thì lấy ảnh trong thư mục public", () => {
  expect(createImageUrls().toPublicUrl("samples/room-1.svg")).toBe("/samples/room-1.svg");
});

test("trang 3 bỏ qua 24 tin đầu, 54 tin chia thành 5 trang", async () => {
  const ranges: unknown[] = [];
  const listings = fakeListings({
    countPublished: async () => 54,
    findPublished: async (range) => { ranges.push(range); return []; },
  });
  expect(await getListingPage({ listings, images }, { page: 3, filters: NO_FILTERS })).toMatchObject({ total: 54, page: 3, totalPages: 5 });
  expect(ranges).toEqual([{ filters: NO_FILTERS, limit: 12, offset: 24 }]);
});

test("không có tin nào thì vẫn là 1 trang", async () => {
  expect((await getListingPage({ listings: fakeListings({}), images }, { page: 1, filters: NO_FILTERS })).totalPages).toBe(1);
});

test.each([
  ["2", 2], [undefined, 1], ["", 1], ["0", 1], ["-1", 1], ["1.5", 1], ["abc", 1], [["2", "3"], 1], ["9".repeat(40), 10_000],
])("số trang trên URL %j thành %i", (value, expected) => {
  expect(parsePage(value)).toBe(expected);
});

test("chi tiết phòng giữ thứ tự ảnh, không có thì trả null", async () => {
  const listings = fakeListings({
    findPublishedById: async (id) =>
      id === "1"
        ? {
            ...base, description: "Mô tả", houseNumber: "", houseRules: "", deposit: 0, maxOccupants: 2,
            updatedAt: new Date(0), fees: [], isSample: false, landlordName: "Cô Hạnh", landlordPhone: "0901 234 567", imageKeys: ["b.jpg", "a.jpg"], amenities: ["Wifi"],
          }
        : null,
  });
  const detail = await getListingDetail({ listings, images }, "1");
  expect(detail?.imageUrls).toEqual(["https://cdn.example.com/b.jpg", "https://cdn.example.com/a.jpg"]);
  expect(detail).toMatchObject({ latitude: 10.77, longitude: 106.66 });
  expect(detail?.contact).toEqual({ status: "available", landlordName: "Cô Hạnh", phone: "0901234567" });
  expect(await getListingDetail({ listings, images }, "2")).toBeNull();
});

test("đọc bộ lọc từ URL rồi ghi lại ra đúng URL cũ", () => {
  const filters = parseFilters({
    khu_vuc: "Phường Diên Hồng", pn: ["3", "1", "9"], gia_tu: "2000000", gia_den: "4000000", dt_tu: "15", dt_den: "25",
    loai: ["room", "dorm_bed"], bep: ["kitchen_private", "x"], tien_ich: ["wifi", "kitchen_shared"],
  });
  expect(filters).toEqual({
    sort: "gia_giam", view: "danh_sach", radiusKm: 3, area: "Phường Diên Hồng", bedrooms: [1, 3], minRent: 2_000_000, maxRent: 4_000_000, minSize: 15, maxSize: 25,
    roomTypes: ["room", "dorm_bed"], kitchens: ["kitchen_private"], amenities: ["wifi"],
  });
  const query = new URLSearchParams(toQuery(filters, 2));
  expect(query.get("trang")).toBe("2");
  expect(parseFilters({ ...Object.fromEntries(query), loai: query.getAll("loai"), pn: query.getAll("pn") })).toEqual(filters);
  expect(toQuery(NO_FILTERS)).toBe("");
});

test("giá trị sai trên URL bị bỏ qua, khoảng ngược thì đảo lại", () => {
  expect(
    parseFilters({ khu_vuc: "a\0b", gia_tu: "-5", gia_den: "abc", loai: "castle", tien_ich: ["wifi", "wifi", "'; drop"] }),
  ).toEqual({ ...NO_FILTERS, amenities: ["wifi"] });
  expect(parseFilters({ gia_tu: "5000000", gia_den: "2000000" })).toMatchObject({ minRent: 2_000_000, maxRent: 5_000_000 });
  expect(parseFilters({ gia_den: "9".repeat(30), dt_den: "99999" })).toMatchObject({ maxRent: 1_000_000_000, maxSize: 10_000 });
});

test("không có kết quả thì chỉ gợi ý điều kiện bỏ đi sẽ ra phòng, nhiều nhất trước", async () => {
  const filters: ListingFilters = { ...NO_FILTERS, area: "Phường Diên Hồng", maxRent: 1_000_000, amenities: ["wifi"] };
  const listings = fakeListings({
    countPublished: async (f) => (f.area === undefined ? 2 : f.maxRent === undefined ? 5 : 0),
  });
  const { suggestions } = await getListingPage({ listings, images }, { page: 1, filters });
  expect(suggestions).toEqual([{ group: "rent", total: 5 }, { group: "area", total: 2 }]);
});

test("khu vực gồm đủ 168 phường, xã, đặc khu hiện hành, kèm số phòng", async () => {
  const listings = fakeListings({
    countPublishedByStreet: async () => [
      { ward: "Phường Thủ Đức", street: "Đường Võ Văn Ngân", total: 1 },
      { ward: "Phường Thủ Đức", street: "Võ Văn Ngân", total: 1 },
      { ward: "Phường Thủ Đức", street: "Đường số 5", total: 1 },
    ],
  });
  const { areaGroups, streets } = await getFilterOptions({ listings, wards: createWardDirectory(), schools: noSchools, streets: noStreets }, NO_FILTERS);
  expect(streets).toEqual([{ ward: "Phường Thủ Đức", name: "Đường số 5", total: 1 }, { ward: "Phường Thủ Đức", name: "Võ Văn Ngân", total: 2 }]);
  const [wards, communes] = areaGroups.map((group) => group.areas);
  expect([wards!.length, communes!.length]).toEqual([113, 55]);
  expect(wards).toContainEqual({ name: "Phường Thủ Đức", total: 3 });
  expect(wards).toContainEqual({ name: "Phường Thủ Dầu Một", total: 0 });
  expect(communes).toContainEqual({ name: "Đặc khu Côn Đảo", total: 0 });
});

test("kiểu bếp tách khỏi tiện ích trong bộ lọc", async () => {
  const listings = fakeListings({
    findAmenities: async () => [
      { code: "wifi", name: "Wifi" },
      { code: "kitchen_private", name: "Bếp riêng" },
      { code: "kitchen_shared", name: "Bếp chung chủ" },
    ],
  });
  const options = await getFilterOptions({ listings, wards: createWardDirectory(), schools: noSchools, streets: noStreets }, NO_FILTERS);
  expect(options.kitchens.map((k) => k.name)).toEqual(["Bếp chung chủ", "Bếp riêng"]);
  expect(options.amenities.map((a) => a.name)).toEqual(["Wifi"]);
});

test("sắp xếp nằm trên URL, mặc định và giá trị lạ là giá giảm dần", () => {
  expect(parseFilters({}).sort).toBe("gia_giam");
  expect(parseFilters({ sap_xep: "abc" }).sort).toBe("gia_giam");
  expect(toQuery(parseFilters({ sap_xep: "gia_tang" }))).toBe("sap_xep=gia_tang");
});

test("lấy phòng theo mã: giữ thứ tự, bỏ mã trùng và phòng không còn, tối đa 6 mã", async () => {
  const asked: string[][] = [];
  const listings = fakeListings({
    findPublishedByIds: async (ids) => {
      asked.push(ids);
      return ids.filter((id) => id !== "gone").toReversed().map((id) => ({ ...base, id, coverImageKey: null }));
    },
  });
  const items = await getListingsByIds({ listings, images }, ["b", "gone", "a", "b", "1", "2", "3", "4", "5"]);
  expect(asked).toEqual([["b", "gone", "a", "1", "2", "3"]]);
  expect(items.map((item) => item.id)).toEqual(["b", "a", "1", "2", "3"]);
});

test("nhãn Mới đăng chỉ dành cho tin trong vòng 3 ngày", () => {
  const now = new Date("2026-12-28T12:00:00Z");
  const isNew = (createdAt: string) =>
    toCardData({ ...base, createdAt: new Date(createdAt), coverImageKey: null }, images, now).isNew;
  expect(isNew("2026-12-28T11:00:00Z")).toBe(true);
  expect(isNew("2026-12-25T12:00:01Z")).toBe(true);
  expect(isNew("2026-12-25T12:00:00Z")).toBe(false);
});

test("tên đường nằm trên URL và bỏ được riêng", () => {
  const filters = parseFilters({ duong: "Võ Văn Ngân", khu_vuc: "Phường Thủ Đức" });
  expect(filters).toMatchObject({ street: "Võ Văn Ngân", area: "Phường Thủ Đức" });
  expect(parseFilters(Object.fromEntries(new URLSearchParams(toQuery(filters))))).toEqual(filters);
  expect(withoutGroup(filters, "street")).toEqual({ ...NO_FILTERS, area: "Phường Thủ Đức" });
  expect(parseFilters({ duong: "a\0b" }).street).toBeUndefined();
});

test("xếp theo khoảng cách chỉ có nghĩa khi đã chọn trường", () => {
  expect(parseFilters({ sap_xep: "gan_truong" }).sort).toBe("gia_giam");
  expect(parseFilters({ sap_xep: "gan_truong", truong: "uit" }).sort).toBe("gan_truong");
  const chosen = withSchool({ ...NO_FILTERS, sort: "gia_tang" }, "uit");
  expect(chosen).toMatchObject({ school: "uit", sort: "gan_truong" });
  expect(withoutGroup(chosen, "school")).toEqual(NO_FILTERS);
});

test("bán kính chỉ nhận mức có sẵn và chỉ khi đã chọn trường", () => {
  expect(parseFilters({ truong: "uit", ban_kinh: "5" }).radiusKm).toBe(5);
  expect(parseFilters({ truong: "uit", ban_kinh: "999" }).radiusKm).toBe(3);
  expect(parseFilters({ ban_kinh: "5" }).radiusKm).toBe(3);
  expect(toQuery(parseFilters({ truong: "uit", ban_kinh: "5" }))).toBe("truong=uit&ban_kinh=5");
});

test("bản đồ lấy mọi phòng khớp bộ lọc, có giới hạn và có tọa độ", async () => {
  const asked: unknown[] = [];
  const listings = fakeListings({ findPublished: async (query) => { asked.push(query); return [{ ...base, coverImageKey: null }]; } });
  const items = await getListingMap({ listings, images }, { ...NO_FILTERS, area: "Phường B" });
  expect(asked).toEqual([{ filters: { ...NO_FILTERS, area: "Phường B" }, limit: MAP_LIMIT, offset: 0 }]);
  expect(items[0]).toMatchObject({ latitude: 10.77, longitude: 106.66 });
});

test("cách xem nằm trên URL và được giữ khi bỏ bộ lọc", () => {
  const filters = parseFilters({ xem: "ban_do", khu_vuc: "Phường B" });
  expect(toQuery(withoutGroup(filters, "area"))).toBe("xem=ban_do");
  expect(parseFilters({ xem: "abc" }).view).toBe("danh_sach");
});

test("trường gần phòng: 3 đại học và 1 trường mỗi cấp khác, gần trước, bỏ trường quá xa", () => {
  const schools = directory([
    school("d", { latitude: 10.81 }), school("c", { latitude: 10.8 }), school("a", { latitude: 10.771 }), school("b", { latitude: 10.78 }),
    school("t2", { type: "thpt", latitude: 10.79 }), school("t1", { type: "thpt", latitude: 10.775 }), school("xa", { type: "mam_non", latitude: 11.5 }),
  ]);
  const items = getNearbySchools({ schools }, { latitude: 10.77, longitude: 106.66 });
  expect(items.map((s) => s.code)).toEqual(["a", "b", "c", "t1"]);
  expect(items[0]!.distanceKm).toBeCloseTo(0.11, 2);
});

test("bộ lọc chỉ gửi các trường chọn được và viết gọn tên", async () => {
  const schools = directory([
    school("x", { name: "Trường Đại học X" }), school("y", { type: "thpt", ward: "Phường B" }), school("z", { type: "thpt", ward: "Phường C" }),
  ]);
  const load = (filters: ListingFilters) => getFilterOptions({ listings: fakeListings({}), wards: createWardDirectory(), schools, streets: noStreets }, filters);
  expect((await load(NO_FILTERS)).schools.map((s) => s.name)).toEqual(["ĐH X"]);
  const { schools: inArea, loadedArea } = await load({ ...NO_FILTERS, area: "Phường B" });
  expect([inArea.map((s) => s.code), loadedArea]).toEqual([["x", "y"], "Phường B"]);
});

test("chọn khu vực thì có thêm các đường chưa có phòng của khu vực đó", async () => {
  const listings = fakeListings({
    countPublishedByStreet: async () => [{ ward: "Phường B", street: "Đường X", total: 2 }, { ward: "Phường C", street: "Đường Z", total: 1 }],
  });
  const streets: StreetDirectory = { inWard: (ward) => (ward === "Phường B" ? ["X", "Y"] : ["Khác"]) };
  const options = await getFilterOptions({ listings, wards: createWardDirectory(), schools: noSchools, streets }, { ...NO_FILTERS, area: "Phường B" });
  expect(options.streets).toEqual([
    { ward: "Phường B", name: "X", total: 2 }, { ward: "Phường B", name: "Y", total: 0 }, { ward: "Phường C", name: "Z", total: 1 },
  ]);
});
