import type { AddressLocator, NewListing } from "./ports";

/** Vị trí tự đặt theo địa chỉ trong tin. Không tìm ra đường thì để trống, chủ trọ tự ghim sau. */
export function locationOf(places: AddressLocator, address: Pick<NewListing, "ward" | "street" | "houseNumber">): Pick<NewListing, "latitude" | "longitude"> {
  return places.locate(address) ?? { latitude: null, longitude: null };
}
