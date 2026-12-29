import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, test, vi } from "vitest";

const OFFLINE = "trang mất mạng";

function load(fetch: () => Promise<unknown>) {
  const handlers: Record<string, (event: unknown) => void> = {};
  const add = vi.fn(async () => {});
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    self: { addEventListener: (name: string, handler: (event: unknown) => void) => { handlers[name] = handler; }, skipWaiting: async () => {} },
    caches: { open: async () => ({ add }), match: async (page: string) => (page === "/mat-mang.html" ? OFFLINE : undefined) },
    Request: class { constructor(public url: string) {} },
    Response, fetch,
  });
  /** undefined nghĩa là để trình duyệt tự tải. */
  const visit = async (request: { mode: string; method: string }) => {
    let answer: Promise<unknown> | undefined;
    handlers.fetch!({ request, preloadResponse: Promise.resolve(undefined), respondWith: (value: Promise<unknown>) => { answer = value; } });
    return answer;
  };
  const install = async () => {
    let done: Promise<unknown> | undefined;
    handlers.install!({ waitUntil: (value: Promise<unknown>) => { done = value; } });
    await done;
    return add.mock.calls as unknown as [{ url: string }][];
  };
  return { visit, install };
}

const page = { mode: "navigate", method: "GET" };
const offline = () => Promise.reject(new TypeError("Failed to fetch"));

test("mất mạng thì hiện trang báo, có mạng thì hiện trang thật", async () => {
  expect(await load(offline).visit(page)).toBe(OFFLINE);
  expect(await load(async () => "trang thật").visit(page)).toBe("trang thật");
});

test("không đụng tới dữ liệu, ảnh và việc gửi form", async () => {
  const { visit } = load(offline);
  expect(await visit({ mode: "cors", method: "GET" })).toBeUndefined();
  expect(await visit({ mode: "navigate", method: "POST" })).toBeUndefined();
});

test("chỉ lưu sẵn trang báo mất mạng, và trang đó không cần tệp nào khác", async () => {
  expect((await load(offline).install()).map(([{ url }]) => url)).toEqual(["/mat-mang.html"]);
  expect(existsSync("public/mat-mang.html")).toBe(true);
  expect(readFileSync("public/mat-mang.html", "utf8")).not.toMatch(/\b(src|href)=|url\(/);
});
