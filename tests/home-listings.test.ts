import { expect, test } from "vitest";
import { getHomeListings } from "@/core/listings/get-home-listings";
import { createImageUrls } from "@/infrastructure/storage/image-urls";

const summary = {
  id: "1", title: "Phòng", roomType: "room" as const, monthlyRent: 3_000_000, areaSqm: 20,
  street: "Đường A", ward: "Phường B", legacyArea: "Quận C", isVerified: false,
};

// Core chạy được với kho dữ liệu giả, tức là không phụ thuộc cơ sở dữ liệu nào.
test("ghép URL ảnh từ khóa ảnh", async () => {
  const result = await getHomeListings({
    listings: {
      countPublished: async () => 2,
      findLatestPublished: async () => [
        { ...summary, coverImageKey: "a/b c.jpg" },
        { ...summary, id: "2", coverImageKey: null },
      ],
    },
    images: createImageUrls("https://cdn.example.com/"),
  });
  expect(result.total).toBe(2);
  expect(result.items.map((i) => i.coverImageUrl)).toEqual(["https://cdn.example.com/a/b%20c.jpg", null]);
});

test("không có baseUrl thì lấy ảnh trong thư mục public", () => {
  expect(createImageUrls().toPublicUrl("samples/room-1.svg")).toBe("/samples/room-1.svg");
});
