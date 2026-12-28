import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import type { ListingDraftStore } from "./ports";

/** Trả về "removed" cả khi nháp không còn, vì kết quả người dùng muốn đã đạt được. */
export async function removeDraft(
  drafts: Pick<ListingDraftStore, "remove">,
  actor: Pick<CurrentUser, "id" | "role"> | null,
  id: string,
): Promise<"removed" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["landlord"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  await drafts.remove(actor.id, id);
  return "removed";
}
