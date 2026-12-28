import { expect, test } from "vitest";
import { getListingDetail } from "@/core/listings/get-listing-detail";
import { getListingPage, parsePage } from "@/core/listings/get-listing-page";
import type { ListingRepository } from "@/core/listings/ports";
import { createImageUrls } from "@/infrastructure/storage/image-urls";

const base = {
  id: "1", title: "Phòng", roomType: "room" as const, monthlyRent: 3_000_000, areaSqm: 20,
  street: "Đường A", ward: "Phường B", legacyArea: "Quận C", isVerified: false,
};
const images = createImageUrls("https://cdn.example.com/");

// Core chạy được với kho dữ liệu giả, tức là không phụ thuộc cơ sở dữ liệu nào.
const fakeListings = (overrides: Partial<ListingRepository>): ListingRepository => ({
  countPublished: async () => 0,
  findPublished: async () => [],
  findPublishedById: async () => null,
  ...overrides,
});

test("ghép URL ảnh từ khóa ảnh", async () => {
  const listings = fakeListings({
    findPublished: async () => [
      { ...base, coverImageKey: "a/b c.jpg" },
      { ...base, id: "2", coverImageKey: null },
    ],
  });
  const result = await getListingPage({ listings, images }, 1);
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
  expect(await getListingPage({ listings, images }, 3)).toMatchObject({ total: 54, page: 3, totalPages: 5 });
  expect(ranges).toEqual([{ limit: 12, offset: 24 }]);
});

test("không có tin nào thì vẫn là 1 trang", async () => {
  expect((await getListingPage({ listings: fakeListings({}), images }, 1)).totalPages).toBe(1);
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
            ...base, description: "Mô tả", houseRules: "", deposit: 0, maxOccupants: 2,
            updatedAt: new Date(0), imageKeys: ["b.jpg", "a.jpg"], amenities: ["Wifi"],
          }
        : null,
  });
  const detail = await getListingDetail({ listings, images }, "1");
  expect(detail?.imageUrls).toEqual(["https://cdn.example.com/b.jpg", "https://cdn.example.com/a.jpg"]);
  expect(await getListingDetail({ listings, images }, "2")).toBeNull();
});
