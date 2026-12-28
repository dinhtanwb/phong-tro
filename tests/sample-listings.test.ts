import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { ROOM_TYPES } from "@/core/listings/types";
import { createSchoolDirectory } from "@/infrastructure/areas/school-directory";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { createSampleListings, SAMPLE_COUNT } from "@/infrastructure/postgres/sample-listings";

const now = Date.parse("2026-12-28T12:00:00Z");
const samples = createSampleListings(createSchoolDirectory().all(), now);
const listings = samples.map(({ listing }) => listing);

test("đủ số phòng, lần nào cũng ra cùng dữ liệu", () => {
  expect(samples).toHaveLength(SAMPLE_COUNT);
  expect(createSampleListings(createSchoolDirectory().all(), now)).toEqual(samples);
});

test("đa dạng: nhiều khu vực, đủ loại phòng, số phòng ngủ và mức giá", () => {
  expect(new Set(listings.map((l) => l.ward)).size).toBeGreaterThan(90);
  expect(new Set(listings.map((l) => l.street)).size).toBeGreaterThan(250);
  for (const type of ROOM_TYPES) expect(listings.filter((l) => l.roomType === type).length).toBeGreaterThan(50);
  for (const bedrooms of [1, 2, 3]) expect(listings.filter((l) => l.bedrooms === bedrooms).length).toBeGreaterThan(50);
  expect(Math.min(...listings.map((l) => l.monthlyRent))).toBeLessThan(1_000_000);
  expect(Math.max(...listings.map((l) => l.monthlyRent))).toBeGreaterThan(12_000_000);
});

test("dữ liệu hợp lý: khu vực có thật, tên phòng khớp tiện ích, giờ giấc khớp nội quy, có ảnh", () => {
  const wards = new Set(createWardDirectory().wardNames());
  for (const { listing, amenities, images, fees } of samples) {
    expect(wards).toContain(listing.ward);
    if (/có gác/.test(listing.title)) expect(amenities).toContain("mezzanine");
    if (/máy lạnh/.test(listing.title)) expect(amenities).toContain("air_conditioner");
    if (amenities.includes("free_hours")) expect(listing.houseRules).not.toContain("Khóa cổng");
    if (amenities.includes("kitchen_shared")) expect(listing.description).not.toContain("không chung với chủ nhà");
    expect(new Set(amenities).size).toBe(amenities.length);
    expect(new Set(fees.map((fee) => fee.type)).size).toBe(fees.length);
    expect(new Set(images).size).toBe(images.length);
    expect(images.every((key) => existsSync(`public/${key}`))).toBe(true);
    expect(listing.updatedAt.getTime()).toBeLessThanOrEqual(now);
    expect(listing.monthlyRent).toBeGreaterThan(0);
  }
});
