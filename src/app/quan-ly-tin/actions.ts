"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { blockListing } from "@/core/listings/block-listing";
import { getReviews } from "@/server/container";
import { getCurrentUser } from "@/server/session";

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu đã ẩn. */
export async function blockListingAction(id: string, reason: string): Promise<string> {
  let result;
  try {
    result = await blockListing(getReviews(), await getCurrentUser(), String(id), String(reason));
  } catch (error) {
    console.error("Ẩn tin vi phạm lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa ẩn được. Bạn thử lại sau ít phút.";
  }
  switch (result) {
    case "sign_in": redirect("/dang-nhap?tiep=/quan-ly-tin");
    case "wrong_role": redirect("/khong-co-quyen");
    case "reason_required": return "Bạn cần ghi lý do.";
    case "not_found": return "Tin này đã bị ẩn, đang chờ duyệt lại hoặc không còn. Bạn tải lại trang.";
  }
  refresh();
  return "";
}
