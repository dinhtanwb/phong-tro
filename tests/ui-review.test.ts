import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { ContactButtons } from "@/app/phong/[id]/contact-buttons";
import { SaveButton } from "@/app/save-button";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/app/save-actions", () => ({}));
vi.mock("@/app/saved", () => ({ useIsSaved: () => true, hasNote: () => false, markSaved: () => {} }));

const sources = readdirSync("src/app", { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => ({ file, text: readFileSync(join("src/app", file), "utf8") }));

test("nút lưu có chữ thì không đặt nhãn khác với chữ đang hiện", () => {
  const html = renderToStaticMarkup(createElement(SaveButton, { id: "1", title: "Phòng A" }));
  expect(html).toContain("Đã lưu, bấm để bỏ");
  expect(html).not.toMatch(/aria-label|aria-pressed/);
});

test("nút lưu chỉ có hình trái tim thì vẫn có nhãn và trạng thái", () => {
  const html = renderToStaticMarkup(createElement(SaveButton, { id: "1", title: "Phòng A", compact: true }));
  expect(html).toContain('aria-label="Lưu tin Phòng A"');
  expect(html).toContain('aria-pressed="true"');
});

test("số điện thoại trên nút gọi không bị ngắt dòng", () => {
  const html = renderToStaticMarkup(createElement(ContactButtons, { contact: { status: "available", landlordName: "A", phone: "0901234567" } }));
  expect(html).toMatch(/<a href="tel:[^>]*whitespace-nowrap/);
});

test("trang có thanh nút dính đáy thì chừa chỗ để không che ô đang nhập", () => {
  const bars = sources.filter(({ text }) => text.includes("sticky bottom-0"));
  expect(bars.length).toBeGreaterThan(0);
  expect(bars.filter(({ text }) => !text.includes("bottom-bar sticky bottom-0")).map(({ file }) => file)).toEqual([]);
  expect(readFileSync("src/app/globals.css", "utf8")).toMatch(/html:has\(\.bottom-bar\) \{\s*scroll-padding-bottom/);
});

test("bản đồ nào cũng dùng nút phóng to, thu nhỏ bằng tiếng Việt", () => {
  const maps = sources.filter(({ text }) => text.includes("L.map("));
  expect(maps.length).toBeGreaterThan(0);
  expect(maps.filter(({ text }) => !text.includes("zoomControl: false") || !text.includes("L.control.zoom(ZOOM_TEXT)")).map(({ file }) => file)).toEqual([]);
});
