import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { cleanText } from "./draft";
import type { ReviewStore } from "./ports";
import type { ListingStatus } from "./types";

export const MAX_BLOCK_REASON_LENGTH = 500;

/** Tin đã từng được duyệt. Tin chờ duyệt thì từ chối, không ẩn. */
export const BLOCKABLE_STATUSES = ["published", "hidden", "rented"] as const satisfies readonly ListingStatus[];
export const isBlockable = (status: ListingStatus) => (BLOCKABLE_STATUSES as readonly ListingStatus[]).includes(status);

type Actor = Pick<CurrentUser, "id" | "role"> | null;

/** Ẩn tin vi phạm, chủ trọ không tự hiện lại hay sửa được. Phải ghi lý do để chủ trọ biết. Không cần đúng bản đã xem: chủ trọ sửa lặt vặt không được làm chậm việc ẩn tin. */
export async function blockListing(
  reviews: Pick<ReviewStore, "block">, actor: Actor, id: string, rawReason: string,
): Promise<"blocked" | "reason_required" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  const reason = cleanText(rawReason, MAX_BLOCK_REASON_LENGTH);
  if (!reason) return "reason_required";
  return (await reviews.block(actor.id, id, reason)) ? "blocked" : "not_found";
}

/** Khôi phục tin bị ẩn nhầm về đúng trạng thái trước khi ẩn. */
export async function unblockListing(
  reviews: Pick<ReviewStore, "unblock">, actor: Actor, id: string,
): Promise<"unblocked" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  return (await reviews.unblock(actor.id, id)) ? "unblocked" : "not_found";
}
