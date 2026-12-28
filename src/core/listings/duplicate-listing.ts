import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { LISTING_ROLES } from "../accounts/roles";
import { listingToDraft } from "./edit-listing";
import type { ListingDraftStore, OwnListingStore } from "./ports";
import { MAX_DRAFTS } from "./save-draft";

export type DuplicateResult = { status: "created"; id: string } | { status: "sign_in" | "wrong_role" | "not_found" | "too_many" };

/**
 * Tạo bản nháp mới từ tin của mình. Không chép ảnh: người thuê cần thấy đúng phòng đang cho thuê,
 * và hai tin dùng chung tệp thì xóa ảnh ở tin này sẽ làm hỏng tin kia.
 */
export async function duplicateListing(
  { own, drafts }: { own: Pick<OwnListingStore, "find">; drafts: Pick<ListingDraftStore, "count" | "create"> },
  actor: Pick<CurrentUser, "id" | "role"> | null,
  id: string,
  amenities: readonly { code: string; name: string }[],
): Promise<DuplicateResult> {
  const access = checkAccess(actor, LISTING_ROLES);
  if (!actor || access !== "ok") return { status: access === "wrong_role" ? "wrong_role" : "sign_in" };
  const found = await own.find(actor.id, id);
  if (!found) return { status: "not_found" };
  if ((await drafts.count(actor.id)) >= MAX_DRAFTS) return { status: "too_many" };
  return { status: "created", id: await drafts.create(actor.id, { ...listingToDraft(found.detail, amenities), images: [] }) };
}
