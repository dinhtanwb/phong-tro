"use server";

import { redirect } from "next/navigation";
import { approveListing } from "@/core/listings/approve-listing";
import { MAX_REJECTION_REASON_LENGTH, rejectListing } from "@/core/listings/reject-listing";
import { cleanText } from "@/core/listings/draft";
import { sendReviewEmail } from "@/core/listings/listing-emails";
import { getMailer, getReviews } from "@/server/container";
import { listingLinks } from "@/server/links";
import { sendLater } from "@/server/send-later";
import { getCurrentUser } from "@/server/session";
import { readText } from "../../read-text";

const NOT_WAITING = "Tin này đã được xử lý, hoặc chủ trọ vừa sửa. Bạn tải lại trang để xem bản mới nhất.";

/** `reason` là lý do từ chối, null nếu tin được duyệt. */
const emailResult = (id: string, reason: string | null) => sendLater(async () => sendReviewEmail({ reviews: getReviews(), mailer: getMailer() }, id, reason, listingLinks(id)));

/** `seen` là lúc sửa cuối của bản đang xem, tính bằng mili giây. Trả về câu báo lỗi. Duyệt được thì về danh sách chờ duyệt. */
export async function approveListingAction(id: string, seen: number): Promise<string> {
  let result;
  try {
    result = await approveListing(getReviews(), await getCurrentUser(), String(id), new Date(Number(seen)));
  } catch (error) {
    console.error("Duyệt tin lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa duyệt được. Bạn thử lại sau ít phút.";
  }
  switch (result) {
    case "approved":
      emailResult(String(id), null);
      redirect(`/duyet-tin?da_duyet=${encodeURIComponent(id)}`);
    case "sign_in": redirect("/dang-nhap?tiep=/duyet-tin");
    case "wrong_role": redirect("/khong-co-quyen");
    case "not_found": return NOT_WAITING;
  }
}

/** `reason` giữ lại chữ đã gõ, vì React xóa trắng form sau mỗi lần gửi. */
export type RejectState = { attempt: number; reason: string; reasonError?: string; error?: string };

/** Từ chối được thì về danh sách chờ duyệt. */
export async function rejectListingAction(id: string, seen: number, previous: RejectState, form: FormData): Promise<RejectState> {
  const reason = readText(form, "reason");
  const state = { attempt: previous.attempt + 1, reason };
  let result;
  try {
    result = await rejectListing(getReviews(), await getCurrentUser(), String(id), new Date(Number(seen)), reason);
  } catch (error) {
    console.error("Từ chối tin lỗi:", error instanceof Error ? error.message : "không rõ");
    return { ...state, error: "Chưa từ chối được. Bạn thử lại sau ít phút." };
  }
  switch (result) {
    case "rejected":
      emailResult(String(id), cleanText(reason, MAX_REJECTION_REASON_LENGTH));
      redirect("/duyet-tin?tu_choi=1");
    case "sign_in": redirect("/dang-nhap?tiep=/duyet-tin");
    case "wrong_role": redirect("/khong-co-quyen");
    case "reason_required": return { ...state, reasonError: "Bạn cần ghi lý do từ chối." };
    case "not_found": return { ...state, error: NOT_WAITING };
  }
}
