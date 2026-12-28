"use server";

import { redirect } from "next/navigation";
import { approveListing } from "@/core/listings/approve-listing";
import { getReviews } from "@/server/container";
import { getCurrentUser } from "@/server/session";

/** Trả về câu báo lỗi. Duyệt được thì về danh sách chờ duyệt. */
export async function approveListingAction(id: string): Promise<string> {
  let result;
  try {
    result = await approveListing(getReviews(), await getCurrentUser(), String(id));
  } catch (error) {
    console.error("Duyệt tin lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa duyệt được. Bạn thử lại sau ít phút.";
  }
  switch (result) {
    case "approved": redirect(`/duyet-tin?da_duyet=${encodeURIComponent(id)}`);
    case "sign_in": redirect("/dang-nhap?tiep=/duyet-tin");
    case "wrong_role": redirect("/khong-co-quyen");
    case "not_found": return "Tin này không còn chờ duyệt. Có thể người khác vừa xử lý xong.";
  }
}
