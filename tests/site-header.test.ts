import { expect, test } from "vitest";
import { NAV_LINKS } from "@/app/site-header";
import { parseFilters } from "@/core/listings/listing-filters";

test("thanh điều hướng mở đúng danh sách và bản đồ", () => {
  const views = NAV_LINKS.map(({ href }) => parseFilters(Object.fromEntries(new URL(href, "http://x").searchParams)).view);
  expect(views).toEqual(["danh_sach", "ban_do"]);
});
