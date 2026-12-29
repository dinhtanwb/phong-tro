"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { blockListing, MAX_BLOCK_REASON_LENGTH, unblockListing } from "@/core/listings/block-listing";
import { cleanText } from "@/core/listings/draft";
import { sendBlockedEmail } from "@/core/listings/listing-emails";
import { getMailer, getReviews } from "@/server/container";
import { listingLinks } from "@/server/links";
import { sendLater } from "@/server/send-later";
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
  sendLater(async () => sendBlockedEmail({ reviews: getReviews(), mailer: getMailer() }, String(id), cleanText(reason, MAX_BLOCK_REASON_LENGTH), listingLinks(String(id))));
  refresh();
  return "";
}

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu đã khôi phục. */
export async function unblockListingAction(id: string): Promise<string> {
  let result;
  try {
    result = await unblockListing(getReviews(), await getCurrentUser(), String(id));
  } catch (error) {
    console.error("Khôi phục tin lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa khôi phục được. Bạn thử lại sau ít phút.";
  }
  switch (result) {
    case "sign_in": redirect("/dang-nhap?tiep=/quan-ly-tin");
    case "wrong_role": redirect("/khong-co-quyen");
    case "not_found": return "Tin này không còn bị ẩn, hoặc đã bị xóa. Bạn tải lại trang.";
  }
  refresh();
  return "";
}
