import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vitest";

const APP = "src/app";
const pages = readdirSync(APP, { recursive: true, encoding: "utf8" }).filter((file) => /(^|\/)page\.tsx$/.test(file));
const needsServer = (file: string) => /requirePage|from "@\/server\//.test(readFileSync(join(APP, file), "utf8"));

test("trang nào phải chờ máy chủ thì có khung chờ riêng", () => {
  const waiting = pages.filter(needsServer);
  expect(waiting.length).toBeGreaterThan(15);
  expect(waiting.filter((file) => !existsSync(join(APP, dirname(file), "loading.tsx")))).toEqual([]);
});

test("không có khung chờ chung ở gốc, để địa chỉ sai trả về đúng mã 404", () => {
  expect(existsSync(join(APP, "loading.tsx"))).toBe(false);
});
