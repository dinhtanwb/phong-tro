import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { LISTING_ROLES } from "../accounts/roles";
import { listingToDraft } from "./edit-listing";
import { copiedImageKey } from "./images";
import type { ImageStorage, ListingDraftStore, OwnListingStore, RemoveImages } from "./ports";
import { MAX_DRAFTS } from "./save-draft";

export type DuplicateResult = { status: "created"; id: string; missingImages: number } | { status: "sign_in" | "wrong_role" | "not_found" | "too_many" };

/**
 * Tạo bản nháp mới từ tin của mình, đủ mọi thông tin và ảnh. Ảnh được chép thành tệp riêng,
 * vì hai tin dùng chung tệp thì xóa ảnh ở tin này sẽ làm hỏng tin kia.
 */
export async function duplicateListing(
  { own, drafts, storage, removeImages }: {
    own: Pick<OwnListingStore, "find">; drafts: Pick<ListingDraftStore, "count" | "create">; storage: Pick<ImageStorage, "copy">; removeImages: RemoveImages;
  },
  actor: Pick<CurrentUser, "id" | "role"> | null,
  id: string,
  amenities: readonly { code: string; name: string }[],
): Promise<DuplicateResult> {
  const access = checkAccess(actor, LISTING_ROLES);
  if (!actor || access !== "ok") return { status: access === "wrong_role" ? "wrong_role" : "sign_in" };
  const found = await own.find(actor.id, id);
  if (!found) return { status: "not_found" };
  if ((await drafts.count(actor.id)) >= MAX_DRAFTS) return { status: "too_many" };
  const { imageKeys } = found.detail;
  const copies = await Promise.allSettled(
    imageKeys.map(async (key) => {
      const copied = copiedImageKey(actor.id, key);
      await storage.copy(key, copied);
      return copied;
    }),
  );
  // Một ảnh hỏng không nên chặn cả việc sao chép: giữ các ảnh chép được và báo số ảnh thiếu.
  const images = copies.flatMap((copy) => (copy.status === "fulfilled" ? [copy.value] : []));
  try {
    const draftId = await drafts.create(actor.id, { ...listingToDraft(found.detail, amenities), images });
    return { status: "created", id: draftId, missingImages: imageKeys.length - images.length };
  } catch (error) {
    await removeImages(images);
    throw error;
  }
}
