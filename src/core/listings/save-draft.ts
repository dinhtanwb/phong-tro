import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import type { DraftValues } from "./draft";
import type { ListingDraftStore } from "./ports";

/** Chặn việc tạo nháp hàng loạt. */
export const MAX_DRAFTS = 20;

export type SaveDraftResult = { status: "saved"; id: string } | { status: "sign_in" | "wrong_role" | "not_found" | "too_many" };

/** `id` null nghĩa là nháp mới. Nháp của người khác được coi như không tồn tại. */
export async function saveDraft(
  drafts: Pick<ListingDraftStore, "count" | "create" | "update">,
  actor: Pick<CurrentUser, "id" | "role"> | null,
  id: string | null,
  values: DraftValues,
): Promise<SaveDraftResult> {
  const access = checkAccess(actor, ["landlord"]);
  if (!actor || access !== "ok") return { status: access === "wrong_role" ? "wrong_role" : "sign_in" };
  if (id !== null) return (await drafts.update(actor.id, id, values)) ? { status: "saved", id } : { status: "not_found" };
  if ((await drafts.count(actor.id)) >= MAX_DRAFTS) return { status: "too_many" };
  return { status: "saved", id: await drafts.create(actor.id, values) };
}
