import { existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { FOOTER_COLUMNS, HomeFooter } from "@/app/home-footer";

const links = FOOTER_COLUMNS.flatMap((column) => column.links);

test("mọi link ở chân trang chủ dẫn tới trang có thật", () => {
  const missing = links.map(({ href }) => href.split("?")[0]!).filter((path) => path !== "/" && !existsSync(`src/app${path}/page.tsx`));
  expect(missing).toEqual([]);
});

test("link chân trang có sẵn trong trang, không chờ hiệu ứng tải xong", () => {
  const html = renderToStaticMarkup(createElement(HomeFooter));
  for (const { label } of links) expect(html).toContain(label);
  expect(html).not.toContain("<canvas");
});
