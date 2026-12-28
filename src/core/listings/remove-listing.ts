import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { LISTING_ROLES } from "../accounts/roles";
import type { OwnListingStore, RemoveImages } from "./ports";

/** Xóa hẳn tin ở mọi trạng thái, kèm tệp ảnh. Trả về "removed" cả khi tin không còn, vì kết quả người dùng muốn đã đạt được. */
export async function removeListing(
  { own, removeImages }: { own: Pick<OwnListingStore, "remove">; removeImages: RemoveImages },
  actor: Pick<CurrentUser, "id" | "role"> | null,
  id: string,
): Promise<"removed" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, LISTING_ROLES);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  await removeImages(await own.remove(actor.id, id));
  return "removed";
}
