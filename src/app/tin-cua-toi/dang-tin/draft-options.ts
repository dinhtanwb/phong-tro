import "server-only";
import { isKitchenCode, KITCHEN_CODES } from "@/core/listings/types";
import { getContainer } from "@/server/container";
import type { DraftOptions } from "./draft-form";

const byText = (a: string, b: string) => a.localeCompare(b, "vi", { numeric: true });

export async function getDraftOptions(): Promise<DraftOptions> {
  const { wards, listings } = getContainer();
  const all = await listings.findAmenities();
  return {
    wards: wards.wardNames().toSorted(byText),
    kitchens: KITCHEN_CODES.flatMap((code) => all.filter((amenity) => amenity.code === code)),
    amenities: all.filter(({ code }) => !isKitchenCode(code)).toSorted((a, b) => byText(a.name, b.name)),
  };
}
