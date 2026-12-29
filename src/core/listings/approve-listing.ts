import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import type { ReviewStore } from "./ports";

/** "not_found" khi tin không còn chờ duyệt, hoặc chủ trọ đã sửa sau lúc admin mở xem (`seen`): không duyệt nội dung chưa ai đọc. */
export async function approveListing(
  reviews: Pick<ReviewStore, "approve">,
  actor: Pick<CurrentUser, "id" | "role"> | null,
  id: string,
  seen: Date,
): Promise<"approved" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  return (await reviews.approve(actor.id, id, seen)) ? "approved" : "not_found";
}
