import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import type { ReviewStore } from "./ports";

/** "not_found" khi tin không còn chờ duyệt, ví dụ admin khác vừa duyệt xong. */
export async function approveListing(
  reviews: Pick<ReviewStore, "approve">,
  actor: Pick<CurrentUser, "role"> | null,
  id: string,
): Promise<"approved" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (access !== "ok") return access;
  return (await reviews.approve(id)) ? "approved" : "not_found";
}
