import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { cleanText } from "./draft";
import type { ReviewStore } from "./ports";

export const MAX_REJECTION_REASON_LENGTH = 500;

/** Từ chối phải ghi lý do để chủ trọ biết cần sửa gì. "not_found" giống approveListing. */
export async function rejectListing(
  reviews: Pick<ReviewStore, "reject">,
  actor: Pick<CurrentUser, "id" | "role"> | null,
  id: string,
  seen: Date,
  rawReason: string,
): Promise<"rejected" | "reason_required" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  const reason = cleanText(rawReason, MAX_REJECTION_REASON_LENGTH);
  if (!reason) return "reason_required";
  return (await reviews.reject(actor.id, id, seen, reason)) ? "rejected" : "not_found";
}
