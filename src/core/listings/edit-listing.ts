import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { LISTING_ROLES } from "../accounts/roles";
import { pointOf } from "../geo";
import { cleanDraft, type DraftValues } from "./draft";
import { FREE } from "./fees";
import { isOwnImage } from "./images";
import { locationOf } from "./locate";
import type { AddressLocator, NewListing, OwnListingStore, RemoveImages } from "./ports";
import { streetName } from "./streets";
import { draftToListing, missingRequirements, type KnownOptions } from "./submit-draft";
import type { ListingDetail, ListingStatus } from "./types";

/** Tin đã cho thuê thì mở cho thuê lại rồi mới sửa. */
export const EDITABLE_STATUSES = ["pending", "published", "rejected", "hidden"] as const satisfies readonly ListingStatus[];
export const isEditable = (status: ListingStatus) => (EDITABLE_STATUSES as readonly ListingStatus[]).includes(status);

const moneyText = (amount: number) => amount.toLocaleString("vi-VN");

/** Đổi tin đã gửi về dạng các ô của form đăng tin, để sửa bằng chính form đó. */
export function listingToDraft(listing: ListingDetail, amenities: readonly { code: string; name: string }[]): DraftValues {
  const fees = listing.fees.flatMap(({ type, unit, amount }) => [
    [`${type}Unit`, amount === 0 ? FREE : unit],
    [`${type}Amount`, amount === 0 ? "" : moneyText(amount)],
  ]);
  return cleanDraft({
    ...Object.fromEntries(fees),
    title: listing.title,
    roomType: listing.roomType,
    areaSqm: String(listing.areaSqm),
    bedrooms: String(listing.bedrooms),
    maxOccupants: String(listing.maxOccupants),
    description: listing.description,
    monthlyRent: moneyText(listing.monthlyRent),
    deposit: listing.deposit === 0 ? "" : moneyText(listing.deposit),
    ward: listing.ward,
    street: listing.street,
    houseNumber: listing.houseNumber,
    legacyArea: listing.legacyArea,
    houseRules: listing.houseRules,
    amenities: amenities.filter(({ name }) => listing.amenities.includes(name)).map(({ code }) => code),
    images: listing.imageKeys,
  });
}

const REVIEWED_FIELDS = ["title", "description", "houseRules", "monthlyRent", "deposit", "ward", "street", "houseNumber", "legacyArea"] as const;

/** Có đổi chữ tự viết, giá, phí, địa chỉ hoặc thêm bớt ảnh không. Đổi thứ tự ảnh, diện tích, tiện ích... thì không cần duyệt lại. */
export function needsReview(before: ListingDetail, after: NewListing): boolean {
  const feeKey = ({ fees }: Pick<ListingDetail, "fees">) => fees.map(({ type, unit, amount }) => `${type} ${unit} ${amount}`).toSorted().join();
  const imageKey = ({ imageKeys }: Pick<ListingDetail, "imageKeys">) => imageKeys.toSorted().join();
  return REVIEWED_FIELDS.some((field) => before[field] !== after[field]) || feeKey(before) !== feeKey(after) || imageKey(before) !== imageKey(after);
}

/** "saved": tin giữ nguyên trạng thái. "sent": tin chờ duyệt lại. */
export type EditListingResult = "saved" | "sent" | "sign_in" | "wrong_role" | "not_ready" | "incomplete" | "not_found";

/** Tin đang hiển thị hoặc đang ẩn chỉ giữ nguyên trạng thái khi không đổi gì cần duyệt, còn lại đều chờ duyệt. Tin của người khác coi như không tồn tại. */
export async function editListing(
  { own, places, removeImages }: { own: Pick<OwnListingStore, "find" | "update">; places: AddressLocator; removeImages: RemoveImages },
  actor: Pick<CurrentUser, "id" | "role" | "emailVerified" | "phone"> | null,
  id: string,
  input: DraftValues,
  known: KnownOptions,
): Promise<EditListingResult> {
  const access = checkAccess(actor, LISTING_ROLES);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  if (missingRequirements(actor).length > 0) return "not_ready";
  const before = await own.find(actor.id, id);
  if (!before || !isEditable(before.status)) return "not_found";
  // Không cho gắn ảnh của người khác vào tin của mình.
  const listing = draftToListing({ ...input, images: input.images.filter((key) => isOwnImage(actor.id, key)) }, known);
  if (!listing) return "incomplete";
  // Tin cũ có thể lưu kèm chữ "Đường" ở đầu. Form bỏ chữ này, nhưng địa chỉ vẫn là một.
  const detail = { ...before.detail, street: streetName(before.detail.street) };
  // Form không hỏi vị trí. Địa chỉ giữ nguyên thì giữ ghim cũ (chủ trọ có thể đã chỉnh), đổi địa chỉ thì đặt lại theo địa chỉ mới.
  const isSamePlace = (["ward", "street", "houseNumber"] as const).every((field) => detail[field] === listing[field]);
  // Đổi địa chỉ cũng gỡ nhãn đã xác minh: chưa ai kiểm tra phòng ở địa chỉ mới.
  const place = isSamePlace ? (pointOf(detail) ?? locationOf(places, listing)) : { ...locationOf(places, listing), isVerified: false as const };
  const status = (before.status === "published" || before.status === "hidden") && !needsReview(detail, listing) ? before.status : "pending";
  if (!(await own.update(actor.id, id, { ...listing, ...place }, status))) return "not_found";
  // Chỉ xóa tệp sau khi đã lưu.
  await removeImages(detail.imageKeys.filter((key) => !listing.imageKeys.includes(key)));
  return status === "pending" ? "sent" : "saved";
}
