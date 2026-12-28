import { afterEach, expect, test, vi } from "vitest";
import { createS3Storage } from "@/infrastructure/storage/s3-storage";

const storage = createS3Storage({ endpoint: "https://s3.vi-du.vn/", region: "auto", bucket: "anh", accessKeyId: "ma", secretAccessKey: "khoa" });
const reply = (body: string, status = 200) => {
  const fetch = vi.fn<(request: Request) => Promise<Response>>(async () => new Response(body, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
afterEach(() => vi.unstubAllGlobals());

test("chép ảnh ngay trong nơi lưu, có ký tên ảnh gốc", async () => {
  const fetch = reply("<CopyObjectResult><ETag>x</ETag></CopyObjectResult>");
  await storage.copy("tin/a.jpg", "tin/b.jpg");
  const request = fetch.mock.lastCall![0];
  expect([request.method, request.url]).toEqual(["PUT", "https://s3.vi-du.vn/anh/tin/b.jpg"]);
  expect(request.headers.get("x-amz-copy-source")).toBe("/anh/tin/a.jpg");
  // Supabase Storage từ chối nếu header này không nằm trong chữ ký.
  expect(request.headers.get("authorization")).toMatch(/SignedHeaders=[^,]*x-amz-copy-source/);
});

test("báo lỗi khi ảnh gốc không còn, kể cả khi S3 trả về mã 200 kèm nội dung lỗi", async () => {
  reply("<Error/>", 404);
  await expect(storage.copy("tin/a.jpg", "tin/b.jpg")).rejects.toThrow("404");
  reply("<Error><Code>InternalError</Code></Error>");
  await expect(storage.copy("tin/a.jpg", "tin/b.jpg")).rejects.toThrow();
});
