import { checkAccess } from "../accounts/access";
import type { CurrentUser, RateLimiter } from "../accounts/ports";
import { LISTING_ROLES } from "../accounts/roles";
import { takeAttempt, type RateRule } from "../accounts/rate-limit";
import { detectImageType, MAX_IMAGE_BYTES, newImageKey } from "./images";
import type { ImageStorage } from "./ports";

/** Đủ cho vài tin một lúc, nhưng không cho dùng trang này làm kho ảnh. */
export const UPLOAD_RULE: RateRule = { max: 100, minutes: 60 };

export type UploadError = "sign_in" | "wrong_role" | "too_large" | "not_image" | "too_many";
export type UploadResult = { ok: true; key: string } | { ok: false; error: UploadError };

export async function uploadImage(
  { storage, limiter }: { storage: Pick<ImageStorage, "put">; limiter: RateLimiter },
  actor: Pick<CurrentUser, "id" | "role"> | null,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<UploadResult> {
  const access = checkAccess(actor, LISTING_ROLES);
  if (!actor || access !== "ok") return { ok: false, error: access === "wrong_role" ? "wrong_role" : "sign_in" };
  if (bytes.length > MAX_IMAGE_BYTES) return { ok: false, error: "too_large" };
  const type = detectImageType(bytes);
  if (!type) return { ok: false, error: "not_image" };
  if ((await takeAttempt(limiter, `tai-anh:${actor.id}`, UPLOAD_RULE)) > 0) return { ok: false, error: "too_many" };
  const key = newImageKey(actor.id, type);
  await storage.put(key, bytes, type);
  return { ok: true, key };
}
