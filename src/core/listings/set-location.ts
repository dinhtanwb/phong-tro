import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { LISTING_ROLES } from "../accounts/roles";
import { distanceKm, type Point } from "../geo";
import type { AddressLocator, OwnListingStore, SchoolDirectory } from "./ports";
import type { ListingStatus } from "./types";

/** Chỉ ghim được sau khi tin đã được duyệt. */
export const LOCATABLE_STATUSES = ["published", "hidden"] as const satisfies readonly ListingStatus[];
export const isLocatable = (status: ListingStatus) => (LOCATABLE_STATUSES as readonly ListingStatus[]).includes(status);

/** Khung bao quanh TP.HCM hiện nay, gồm cả Bình Dương, Bà Rịa - Vũng Tàu và Côn Đảo. */
const CITY = { south: 8.5, north: 11.6, west: 106.2, east: 107.7 };
/** Rộng tay cho các xã lớn, nhưng đủ để không ghim nhờ sang khu có trường đại học. */
export const MAX_KM_FROM_WARD = 10;

/** Chưa có ranh giới phường, nên so với trường gần nhất trong phường và chỗ mà địa chỉ trong tin chỉ tới (`expected`). Không có cả hai thì chỉ kiểm tra khung thành phố. */
export function checkPlace(point: Point, ward: string, schools: Pick<SchoolDirectory, "all">, expected: Point | null = null): "ok" | "outside_city" | "far_from_ward" {
  const { latitude, longitude } = point;
  // Viết theo chiều "nằm trong", để giá trị không phải số cũng bị loại.
  if (!(latitude >= CITY.south && latitude <= CITY.north && longitude >= CITY.west && longitude <= CITY.east)) return "outside_city";
  const known: Point[] = [...schools.all().filter((school) => school.ward === ward), ...(expected ? [expected] : [])];
  const distances = known.map((place) => distanceKm(point, place));
  return distances.length > 0 && Math.min(...distances) > MAX_KM_FROM_WARD ? "far_from_ward" : "ok";
}

/** 6 chữ số thập phân là chính xác tới khoảng 10 cm. */
const round = (degrees: number) => Math.round(degrees * 1e6) / 1e6;

export type SetLocationResult = "saved" | "outside_city" | "far_from_ward" | "not_found" | "sign_in" | "wrong_role";

/** Ghim không làm tin phải duyệt lại. Tin của người khác hoặc chưa được duyệt coi như không tồn tại. */
export async function setLocation(
  { own, places, schools }: { own: Pick<OwnListingStore, "find" | "setLocation">; places: AddressLocator; schools: Pick<SchoolDirectory, "all"> },
  actor: Pick<CurrentUser, "id" | "role"> | null,
  id: string,
  input: Point,
): Promise<SetLocationResult> {
  const access = checkAccess(actor, LISTING_ROLES);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  const found = await own.find(actor.id, id);
  if (!found || !isLocatable(found.status)) return "not_found";
  const point = { latitude: round(input.latitude), longitude: round(input.longitude) };
  const place = checkPlace(point, found.detail.ward, schools, places.locate(found.detail));
  if (place !== "ok") return place;
  return (await own.setLocation(actor.id, id, point)) ? "saved" : "not_found";
}
