import { expect, test } from "vitest";
import { contentSecurityPolicy } from "@/app/browser-security";
import { config } from "@/proxy";

const rule = (policy: string, name: string) => policy.split("; ").find((part) => part.startsWith(`${name} `));

test("script chỉ chạy khi có mã của lần mở trang này", () => {
  const script = rule(contentSecurityPolicy("abc"), "script-src")!;
  expect(script).toContain("'nonce-abc'");
  expect(script).not.toContain("unsafe");
  expect(rule(contentSecurityPolicy("abc", { isDev: true }), "script-src")).toContain("'unsafe-eval'");
});

test("ảnh chỉ lấy từ web mình, bản đồ và nơi lưu ảnh", () => {
  expect(rule(contentSecurityPolicy("a", { imageBaseUrl: "https://anh.example.com/phong?x=1" }), "img-src"))
    .toBe("img-src 'self' data: blob: https://tile.openstreetmap.org https://anh.example.com");
  for (const imageBaseUrl of [undefined, "", "/anh", "javascript:alert(1)", "https://a.com; script-src *"]) {
    expect(rule(contentSecurityPolicy("a", { imageBaseUrl }), "img-src")).toBe("img-src 'self' data: blob: https://tile.openstreetmap.org");
  }
});

test("áp dụng cho mọi trang, bỏ qua API và tệp tĩnh", () => {
  const matches = new RegExp(`^${config.matcher[0]!.source}$`);
  for (const path of ["/", "/phong/1", "/tin-cua-toi/dang-tin", "/apis"]) expect(path).toMatch(matches);
  for (const path of ["/api/anh", "/_next/static/a.js", "/sw.js", "/icons/a.png", "/mat-mang.html"]) expect(path).not.toMatch(matches);
});
