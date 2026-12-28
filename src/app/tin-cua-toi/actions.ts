"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { changeStatus, type StatusChange } from "@/core/listings/change-status";
import { duplicateListing } from "@/core/listings/duplicate-listing";
import { removeDraft } from "@/core/listings/remove-draft";
import { removeListing } from "@/core/listings/remove-listing";
import { getContainer, getDrafts, getImageStorage, getOwnListings, removeImages } from "@/server/container";
import { getCurrentUser } from "@/server/session";

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu đã xóa. */
export async function removeDraftAction(id: string): Promise<string> {
  let result;
  try {
    result = await removeDraft({ drafts: getDrafts(), removeImages }, await getCurrentUser(), String(id));
  } catch (error) {
    console.error("Xóa nháp lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa xóa được. Bạn thử lại sau ít phút.";
  }
  if (result === "sign_in") redirect("/dang-nhap?tiep=/tin-cua-toi");
  if (result === "wrong_role") redirect("/khong-co-quyen");
  refresh();
  return "";
}

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu đã đổi. */
export async function changeStatusAction(id: string, change: StatusChange): Promise<string> {
  let result;
  try {
    result = await changeStatus(getOwnListings(), await getCurrentUser(), String(id), String(change));
  } catch (error) {
    console.error("Đổi trạng thái tin lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa đổi được. Bạn thử lại sau ít phút.";
  }
  if (result === "sign_in") redirect("/dang-nhap?tiep=/tin-cua-toi");
  if (result === "wrong_role") redirect("/khong-co-quyen");
  refresh();
  return result === "changed" ? "" : "Tin vừa đổi trạng thái ở nơi khác. Bạn xem lại rồi thử tiếp.";
}

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu đã xóa. */
export async function removeListingAction(id: string): Promise<string> {
  let result;
  try {
    result = await removeListing({ own: getOwnListings(), removeImages }, await getCurrentUser(), String(id));
  } catch (error) {
    console.error("Xóa tin lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa xóa được. Bạn thử lại sau ít phút.";
  }
  if (result === "sign_in") redirect("/dang-nhap?tiep=/tin-cua-toi");
  if (result === "wrong_role") redirect("/khong-co-quyen");
  refresh();
  return "";
}

/** Trả về câu báo lỗi. Chép được thì mở bản nháp mới. */
export async function duplicateListingAction(id: string): Promise<string> {
  let result;
  try {
    const amenities = await getContainer().listings.findAmenities();
    result = await duplicateListing({ own: getOwnListings(), drafts: getDrafts(), storage: getImageStorage(), removeImages }, await getCurrentUser(), String(id), amenities);
  } catch (error) {
    console.error("Sao chép tin lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa sao chép được. Bạn thử lại sau ít phút.";
  }
  switch (result.status) {
    case "created": redirect(`/tin-cua-toi/dang-tin/${result.id}?sao_chep=1${result.missingImages > 0 ? `&thieu_anh=${result.missingImages}` : ""}`);
    case "sign_in": redirect("/dang-nhap?tiep=/tin-cua-toi");
    case "wrong_role": redirect("/khong-co-quyen");
    case "not_found": return "Không tìm thấy tin này, có thể bạn đã xóa nó.";
    case "too_many": return "Bạn có quá nhiều bản nháp. Xóa bớt rồi thử lại.";
  }
}
