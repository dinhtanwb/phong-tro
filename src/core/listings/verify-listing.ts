import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import type { ReviewStore } from "./ports";

type Actor = Pick<CurrentUser, "id" | "role"> | null;

/**
 * Gắn nhãn "Đã xác minh": đã kiểm tra phòng có thật, khác với duyệt nội dung.
 * "not_found" khi tin không còn hiển thị, là phòng minh họa, hoặc đã được sửa sau lúc admin mở xem (`seen`).
 */
export async function verifyListing(
  reviews: Pick<ReviewStore, "verify">, actor: Actor, id: string, seen: Date,
): Promise<"done" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  return (await reviews.verify(actor.id, id, seen)) ? "done" : "not_found";
}

/** Gỡ nhãn được ở mọi trạng thái của tin, và không cần đúng bản đã xem: gỡ nhầm ít hại hơn để sót nhãn sai. */
export async function unverifyListing(
  reviews: Pick<ReviewStore, "unverify">, actor: Actor, id: string,
): Promise<"done" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  return (await reviews.unverify(actor.id, id)) ? "done" : "not_found";
}
