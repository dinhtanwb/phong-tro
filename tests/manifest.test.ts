import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import manifest from "@/app/manifest";

/** Chiều rộng và cao ghi trong phần đầu tệp PNG. */
const pngSize = (path: string) => {
  const bytes = readFileSync(path);
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
};

test("đủ điều kiện để cài lên màn hình chính", () => {
  const { icons = [], name, short_name, start_url, display } = manifest();
  expect({ start_url, display }).toEqual({ start_url: "/", display: "standalone" });
  expect(name).toBeTruthy();
  // Dài hơn thì điện thoại cắt bớt tên dưới icon.
  expect(short_name!.length).toBeLessThanOrEqual(12);
  expect(icons.map(({ sizes }) => sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(icons.some(({ purpose }) => purpose === "maskable")).toBe(true);
  for (const { src, sizes } of icons) expect(pngSize(`public${src}`)).toBe(sizes);
  expect(existsSync("src/app/apple-icon.png")).toBe(true);
});
