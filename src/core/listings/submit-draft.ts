import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { LISTING_ROLES } from "../accounts/roles";
import { normalizePhone } from "./contact";
import type { DraftValues } from "./draft";
import { draftErrors } from "./draft-errors";
import { draftFees } from "./draft-fees";
import { locationOf } from "./locate";
import { parseMoney } from "./parse-number";
import type { AddressLocator, ListingDraftStore, NewListing } from "./ports";
import { streetName } from "./streets";
import { ROOM_TYPES } from "./types";

export type KnownOptions = { wards: readonly string[]; amenities: readonly string[] };

/** Đổi bản nháp thành tin hoàn chỉnh. Trả về null nếu còn chỗ thiếu hoặc sai. */
export function draftToListing(values: DraftValues, known: KnownOptions): NewListing | null {
  const roomType = ROOM_TYPES.find((type) => type === values.roomType);
  const monthlyRent = parseMoney(values.monthlyRent);
  if (Object.keys(draftErrors(values, known.wards)).length > 0 || !roomType || monthlyRent === null) return null;
  return {
    title: values.title,
    description: values.description,
    houseRules: values.houseRules,
    roomType,
    monthlyRent,
    deposit: parseMoney(values.deposit) ?? 0,
    areaSqm: Number(values.areaSqm),
    // Phòng trọ và giường ở ghép luôn tính là 1 phòng ngủ, để bộ lọc không bị sai.
    bedrooms: roomType === "room" || roomType === "dorm_bed" ? 1 : Number(values.bedrooms),
    maxOccupants: Number(values.maxOccupants),
    houseNumber: values.houseNumber,
    street: streetName(values.street),
    ward: values.ward,
    legacyArea: values.legacyArea,
    // Form không hỏi vị trí, nơi gọi đặt theo địa chỉ.
    latitude: null,
    longitude: null,
    fees: draftFees(values),
    imageKeys: values.images,
    amenityCodes: values.amenities.filter((code) => known.amenities.includes(code)),
  };
}

export type Requirement = "email" | "phone";

/** Những việc phải làm ở trang Tài khoản trước khi gửi tin, để người thuê luôn liên hệ được với người có thật. */
export const missingRequirements = ({ emailVerified, phone }: Pick<CurrentUser, "emailVerified" | "phone">): Requirement[] => [
  ...(emailVerified ? [] : ["email" as const]),
  ...(normalizePhone(phone) ? [] : ["phone" as const]),
];

export type SubmitDraftResult = { status: "sent"; id: string } | { status: "sign_in" | "wrong_role" | "not_ready" | "incomplete" | "not_found" };

export async function submitDraft(
  { drafts, places }: { drafts: Pick<ListingDraftStore, "find" | "submit">; places: AddressLocator },
  actor: Pick<CurrentUser, "id" | "role" | "emailVerified" | "phone"> | null,
  id: string,
  known: KnownOptions,
): Promise<SubmitDraftResult> {
  const access = checkAccess(actor, LISTING_ROLES);
  if (!actor || access !== "ok") return { status: access === "wrong_role" ? "wrong_role" : "sign_in" };
  if (missingRequirements(actor).length > 0) return { status: "not_ready" };
  const draft = await drafts.find(actor.id, id);
  if (!draft) return { status: "not_found" };
  if (!draftToListing(draft, known)) return { status: "incomplete" };
  const listingId = await drafts.submit(actor.id, id, (latest) => {
    const listing = draftToListing(latest, known);
    return listing && { ...listing, ...locationOf(places, listing) };
  });
  return listingId ? { status: "sent", id: listingId } : { status: "not_found" };
}
