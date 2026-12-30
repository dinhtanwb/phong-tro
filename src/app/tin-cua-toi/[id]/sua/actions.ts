"use server";

import { redirect } from "next/navigation";
import { cleanDraft } from "@/core/listings/draft";
import { editListing } from "@/core/listings/edit-listing";
import { getContainer, getOwnListings, removeImages } from "@/server/container";
import { getCurrentUser } from "@/server/session";
import { reportError } from "@/server/report-error";
import type { DraftState, SaveRequest } from "../../dang-tin/actions";

/** Lưu được thì về trang Tin của tôi. */
export async function editListingAction(id: string, _: DraftState, { values }: SaveRequest): Promise<DraftState> {
  let result;
  try {
    const { listings, places, wards } = getContainer();
    const amenities = (await listings.findAmenities()).map(({ code }) => code);
    result = await editListing(
      { own: getOwnListings(), places, removeImages }, await getCurrentUser(), String(id), cleanDraft({ ...values }), { wards: wards.wardNames(), amenities },
    );
  } catch (error) {
    reportError("Sửa tin", error);
    return { outcome: "failed" };
  }
  switch (result) {
    case "saved": redirect("/tin-cua-toi?da_sua=2");
    case "sent": redirect("/tin-cua-toi?da_sua=1");
    case "sign_in": redirect("/dang-nhap?tiep=/tin-cua-toi");
    case "wrong_role": redirect("/khong-co-quyen");
    default: return { outcome: result };
  }
}
