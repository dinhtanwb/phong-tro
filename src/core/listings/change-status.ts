import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { LISTING_ROLES } from "../accounts/roles";
import type { OwnListingStore } from "./ports";
import type { ListingStatus } from "./types";

/**
 * Những lần đổi trạng thái chủ trọ tự làm được, không cần duyệt lại vì nội dung đã được duyệt.
 * Không có đường nào từ "pending" hoặc "rejected" lên "published". Khi admin ẩn tin vi phạm (S3-28)
 * phải dùng dấu riêng, vì chủ trọ tự hiện lại được tin "hidden".
 */
export const STATUS_CHANGES = {
  hide: { from: ["published"], to: "hidden" },
  show: { from: ["hidden"], to: "published" },
  mark_rented: { from: ["published", "hidden"], to: "rented" },
  reopen: { from: ["rented"], to: "published" },
} as const satisfies Record<string, { from: readonly ListingStatus[]; to: ListingStatus }>;
export type StatusChange = keyof typeof STATUS_CHANGES;

const CHANGES = Object.keys(STATUS_CHANGES) as StatusChange[];
const allows = (change: StatusChange, status: ListingStatus) => (STATUS_CHANGES[change].from as readonly ListingStatus[]).includes(status);
export const changesFrom = (status: ListingStatus): StatusChange[] => CHANGES.filter((change) => allows(change, status));

/** "not_found" khi không phải tin của mình, hoặc tin đã sang trạng thái khác. */
export async function changeStatus(
  own: Pick<OwnListingStore, "changeStatus">,
  actor: Pick<CurrentUser, "id" | "role"> | null,
  id: string,
  requested: string,
): Promise<"changed" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, LISTING_ROLES);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  const change = CHANGES.find((name) => name === requested);
  if (!change) return "not_found";
  const { from, to } = STATUS_CHANGES[change];
  return (await own.changeStatus(actor.id, id, from, to)) ? "changed" : "not_found";
}
