import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import NotFoundPage from "@/app/not-found";
import { NAV_LINKS } from "@/app/site-header";

test("trang 404 nói rõ chuyện gì và có lối đi tiếp", () => {
  const html = renderToStaticMarkup(createElement(NotFoundPage));
  expect(html).toContain("Không tìm thấy trang này");
  for (const { href, label } of NAV_LINKS) expect(html).toMatch(new RegExp(`href="${href.replace("?", "\\?")}"[^>]*>${label}<`));
});
