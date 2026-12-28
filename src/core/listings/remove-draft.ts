import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { LISTING_ROLES } from "../accounts/roles";
import type { ListingDraftStore, RemoveImages } from "./ports";

/** Trả về "removed" cả khi nháp không còn, vì kết quả người dùng muốn đã đạt được. */
export async function removeDraft(
  { drafts, removeImages }: { drafts: Pick<ListingDraftStore, "find" | "remove">; removeImages: RemoveImages },
  actor: Pick<CurrentUser, "id" | "role"> | null,
  id: string,
): Promise<"removed" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, LISTING_ROLES);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  const draft = await drafts.find(actor.id, id);
  await drafts.remove(actor.id, id);
  await removeImages(draft?.images ?? []);
  return "removed";
}
