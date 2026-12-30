import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import type { RateLimiter } from "@/core/accounts/ports";
import { cleanDraft } from "@/core/listings/draft";
import { copiedImageKey, detectImageType, isOwnImage, MAX_IMAGE_BYTES, newImageKey } from "@/core/listings/images";
import type { ImageStorage } from "@/core/listings/ports";
import { uploadImage } from "@/core/listings/upload-image";
import { createImageUrls } from "@/infrastructure/storage/image-urls";
import { createLocalStorage } from "@/infrastructure/storage/local-storage";

const an = "11111111-1111-4111-8111-111111111111";
const binh = "22222222-2222-4222-8222-222222222222";
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const fake = (retryAt: Date | null = null) => ({
  storage: { put: vi.fn<ImageStorage["put"]>(async () => {}) },
  limiter: { take: vi.fn<RateLimiter["take"]>(async () => retryAt), clear: vi.fn<RateLimiter["clear"]>(async () => {}) },
});

test("nhận dạng ảnh theo nội dung, không nhận SVG hay HTML", () => {
  expect(detectImageType(jpeg)).toBe("image/jpeg");
  expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
  expect(detectImageType(new TextEncoder().encode("RIFF1234WEBP"))).toBe("image/webp");
  for (const text of ["<svg onload=alert(1)>", "<html>", "RIFF1234WAVE", ""]) expect(detectImageType(new TextEncoder().encode(text))).toBeNull();
});

test("chủ trọ tải ảnh lên, khóa ảnh gắn với người tải", async () => {
  const deps = fake();
  const result = await uploadImage(deps, { id: an, role: "landlord" }, jpeg);
  expect(result.ok && isOwnImage(an, result.key)).toBe(true);
  expect(result.ok && isOwnImage(binh, result.key)).toBe(false);
  expect(deps.storage.put).toHaveBeenCalledWith(expect.stringMatching(/\.jpg$/), jpeg, "image/jpeg");
});

test("từ chối người không phải chủ trọ, tệp lạ, tệp quá lớn hoặc tải quá nhiều", async () => {
  const deps = fake(new Date(Date.now() + 60_000));
  const landlord = { id: an, role: "landlord" as const };
  expect(await uploadImage(deps, null, jpeg)).toEqual({ ok: false, error: "sign_in" });
  expect(await uploadImage(deps, { id: an, role: "renter" }, jpeg)).toEqual({ ok: false, error: "wrong_role" });
  expect(await uploadImage(deps, landlord, new Uint8Array(MAX_IMAGE_BYTES + 1))).toEqual({ ok: false, error: "too_large" });
  expect(await uploadImage(deps, landlord, new Uint8Array([1, 2, 3]))).toEqual({ ok: false, error: "not_image" });
  expect(await uploadImage(deps, landlord, jpeg)).toEqual({ ok: false, error: "too_many" });
  expect(deps.storage.put).not.toHaveBeenCalled();
});

test("bản nháp chỉ giữ khóa ảnh đúng mẫu", () => {
  const key = newImageKey(an, "image/png");
  expect(cleanDraft({ images: [key, key, "https://trang-gia.com/a.jpg", "../../bi-mat", "samples/room-1.svg", 5] }).images).toEqual([key]);
});

test("ảnh mẫu luôn lấy từ trang web, ảnh tải lên lấy từ nơi lưu ảnh", () => {
  const key = newImageKey(an, "image/jpeg");
  expect(createImageUrls("https://anh.vi-du.vn/").toPublicUrl(key)).toBe(`https://anh.vi-du.vn/${key}`);
  expect(createImageUrls("https://anh.vi-du.vn").toPublicUrl("samples/room-1.jpg")).toBe("/samples/room-1.jpg");
  expect(createImageUrls("").toPublicUrl(key)).toBe(`/anh/${key}`);
});

test("lưu ảnh trên máy, không ghi hay đọc ra ngoài thư mục", async () => {
  const folder = await mkdtemp(join(tmpdir(), "anh-"));
  try {
    const storage = createLocalStorage(folder);
    const key = newImageKey(an, "image/jpeg");
    await storage.put(key, jpeg, "image/jpeg");
    expect(new Uint8Array((await storage.read(key))!)).toEqual(jpeg);
    const copied = copiedImageKey(an, key);
    await storage.copy(key, copied);
    await storage.remove(key);
    await storage.remove(key);
    expect(new Uint8Array((await storage.read(copied))!)).toEqual(jpeg);
    await expect(storage.copy(key, copied)).rejects.toThrow();
    expect(await storage.read(key)).toBeNull();
    await expect(storage.remove("../ngoai.jpg")).rejects.toThrow();
    await expect(storage.put("../ngoai.jpg", jpeg, "image/jpeg")).rejects.toThrow();
    expect(await storage.read("../../etc/passwd")).toBeNull();
    expect(await readdir(folder)).toEqual(["tin"]);
  } finally {
    await rm(folder, { recursive: true });
  }
});
