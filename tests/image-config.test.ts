import { expect, test } from "vitest";
import { MAX_SIDE } from "@/app/tin-cua-toi/dang-tin/shrink-image";
import { imageConfig } from "@/infrastructure/storage/image-config";

test("chỉ thu nhỏ ảnh trong nơi lưu ảnh của mình", () => {
  expect(imageConfig("https://anh.example.com/kho/").remotePatterns).toEqual([
    { protocol: "https", hostname: "anh.example.com", port: "", pathname: "/kho/**", search: "" },
  ]);
  expect(imageConfig("https://anh.example.com").remotePatterns).toEqual([
    { protocol: "https", hostname: "anh.example.com", port: "", pathname: "/**", search: "" },
  ]);
});

test("địa chỉ trống hoặc viết sai thì không cho máy chủ ngoài nào", () => {
  for (const url of [undefined, "", "anh.example.com", "ftp://anh.example.com"]) expect(imageConfig(url).remotePatterns).toEqual([]);
});

test("không phóng ảnh lớn hơn bản gốc", () => {
  expect(Math.max(...(imageConfig().deviceSizes ?? []))).toBe(MAX_SIDE);
});
