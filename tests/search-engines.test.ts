import { afterEach, expect, test, vi } from "vitest";
import { ALLOW_INDEXING } from "@/app/indexing";
import { getPublicPages } from "@/core/listings/public-pages";
import { fakeListings } from "./fake-listing";

vi.mock("server-only", () => ({}));
afterEach(() => vi.unstubAllEnvs());

test("còn dữ liệu mẫu nên vẫn chặn công cụ tìm kiếm", async () => {
  vi.stubEnv("APP_URL", "https://example.com");
  const { default: robots } = await import("@/app/robots");
  expect(ALLOW_INDEXING).toBe(false);
  // Không mời Google đọc sitemap, nhưng cũng không cấm vào trang, để Google đọc được thẻ noindex.
  expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: undefined });
});

test("sitemap có trang chính, khu vực đang có phòng và từng phòng, kèm ngày cập nhật", async () => {
  const updatedAt = new Date("2026-03-02T00:00:00Z");
  const listings = fakeListings({ findIndexable: async () => [{ id: "a", ward: "Phường A", latitude: 10.77, longitude: 106.66, updatedAt }] });
  const pages = await getPublicPages({ listings, wards: { wardNames: () => ["Phường A", "Phường B"], codeOf: () => null } });
  expect(pages.map(({ path }) => path)).toEqual(["/", "/quy-dinh-dang-tin", "/khu-vuc/phuong-a", "/phong/a"]);
  expect(pages.at(-1)).toEqual({ path: "/phong/a", updatedAt });
});
