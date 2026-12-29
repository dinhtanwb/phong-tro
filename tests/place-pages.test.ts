import { expect, test } from "vitest";
import { summaryOf } from "@/app/place-summary";
import { getBusyAreas } from "@/core/listings/get-busy-areas";
import { getPlaceListings } from "@/core/listings/get-place-listings";
import { NO_FILTERS } from "@/core/listings/listing-filters";
import { schoolLabel, schoolPath, schoolsInWard } from "@/core/listings/school-page";
import { findWard, wardPath } from "@/core/listings/ward-slug";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { createSchoolDirectory } from "@/infrastructure/areas/school-directory";
import { createImageUrls } from "@/infrastructure/storage/image-urls";
import { fakeListings } from "./fake-listing";
import { school } from "./fake-schools";

test("mọi phường, xã, đặc khu có một địa chỉ riêng, không trùng nhau, chỉ gồm chữ thường không dấu", () => {
  const wards = createWardDirectory();
  const names = wards.wardNames();
  const slugs = names.map((name) => wardPath(wards, name).replace("/khu-vuc/", ""));
  expect(new Set(slugs).size).toBe(names.length);
  for (const [i, slug] of slugs.entries()) {
    expect(slug).toMatch(/^(phuong|xa|dac-khu)-[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(findWard(wards, slug)).toBe(names[i]);
  }
  expect(wardPath(wards, "Phường Diên Hồng")).toBe("/khu-vuc/phuong-dien-hong");
  // Hai xã này bỏ dấu thì trùng tên.
  expect([wardPath(wards, "Xã Thanh An"), wardPath(wards, "Xã Thạnh An")]).toEqual(["/khu-vuc/xa-thanh-an-25807", "/khu-vuc/xa-thanh-an-27676"]);
  expect(wardPath(wards, "Phường Cũ")).toBe("/?khu_vuc=Ph%C6%B0%E1%BB%9Dng%20C%C5%A9");
  for (const slug of ["", "phuong-khong-co", "Phường Diên Hồng"]) expect(findWard(wards, slug)).toBeNull();
});

test("khoảng giá lấy từ phòng rẻ nhất và đắt nhất của đúng nơi đó", async () => {
  const listings = fakeListings({
    countPublished: async () => 30,
    findPublished: async ({ filters, limit }) => {
      expect(filters.area).toBe("Phường A");
      return limit === 1 ? [{ monthlyRent: filters.sort === "gia_tang" ? 1_800_000 : 6_000_000 } as never] : [];
    },
  });
  const place = await getPlaceListings({ listings, images: createImageUrls() }, { ...NO_FILTERS, area: "Phường A" });
  expect(place).toMatchObject({ total: 30, rent: { min: 1_800_000, max: 6_000_000 } });
  expect(summaryOf(place)).toBe("Có 30 phòng, giá từ 1,8 triệu đến 6 triệu mỗi tháng.");
});

test("nơi chưa có phòng, hoặc chỉ có một mức giá", () => {
  expect(summaryOf({ total: 0, rent: null })).toBe("Hiện chưa có phòng nào đang hiển thị ở đây.");
  expect(summaryOf({ total: 1, rent: { min: 2_500_000, max: 2_500_000 } })).toBe("Có 1 phòng, giá 2,5 triệu mỗi tháng.");
});

test("gộp số phòng theo đường và theo khu vực, nhiều phòng lên trước", async () => {
  const listings = fakeListings({
    countPublishedByStreet: async () => [
      { ward: "Phường A", street: "Tô Hiến Thành", total: 2 }, { ward: "Phường A", street: "Đường Lý Thường Kiệt", total: 1 }, { ward: "Phường A", street: "Lý Thường Kiệt", total: 3 },
      { ward: "Phường B", street: "Tô Ký", total: 1 }, { ward: "Phường C", street: "Tô Ký", total: 2 }, { ward: "Phường C", street: "Lê Lợi", total: 2 },
    ],
  });
  expect(await getBusyAreas({ listings }, "Phường A")).toEqual({
    streets: [{ name: "Lý Thường Kiệt", total: 4 }, { name: "Tô Hiến Thành", total: 2 }],
    otherWards: [{ name: "Phường C", total: 4 }, { name: "Phường B", total: 1 }],
  });
});

test("trang của trường: tên ngắn kèm cơ sở, mã nào cũng thành địa chỉ hợp lệ", () => {
  expect(schoolLabel({ name: "Trường Đại học Bách khoa", campus: "Lý Thường Kiệt" })).toBe("ĐH Bách khoa (Lý Thường Kiệt)");
  expect(schoolLabel({ name: "Trường Đại học Bách khoa", campus: null })).toBe("ĐH Bách khoa");
  for (const { code } of createSchoolDirectory().all()) expect(schoolPath(code)).toMatch(/^\/truong\/[a-z0-9_]{1,40}$/);
});

test("trường trong phường: đúng phường, đại học lên trước", () => {
  const all = [school("c1", { type: "tieu_hoc" }), school("dh", { type: "dai_hoc" }), school("khac", { ward: "Phường B" }), school("c3", { type: "thpt" })];
  expect(schoolsInWard({ all: () => all, find: () => null }, "Phường A").map(({ code }) => code)).toEqual(["dh", "c3", "c1"]);
});
