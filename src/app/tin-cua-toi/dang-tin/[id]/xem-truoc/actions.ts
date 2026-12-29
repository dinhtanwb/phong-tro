"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { submitDraft, SUBMIT_RULE } from "@/core/listings/submit-draft";
import { getContainer, getDrafts, getRateLimiter } from "@/server/container";
import { getCurrentUser } from "@/server/session";
import { reportError } from "@/server/report-error";

/** Trả về câu báo lỗi. Gửi được thì chuyển sang trang Tin của tôi. */
export async function submitDraftAction(id: string): Promise<string> {
  let result;
  try {
    const { listings, places, wards } = getContainer();
    const amenities = (await listings.findAmenities()).map(({ code }) => code);
    result = await submitDraft({ drafts: getDrafts(), places, limiter: getRateLimiter() }, await getCurrentUser(), String(id), { wards: wards.wardNames(), amenities });
  } catch (error) {
    reportError("Gửi duyệt", error);
    return "Chưa gửi được. Bạn thử lại sau ít phút.";
  }
  switch (result.status) {
    case "sent": redirect("/tin-cua-toi?da_gui=1");
    case "sign_in": redirect("/dang-nhap?tiep=/tin-cua-toi");
    case "wrong_role": redirect("/khong-co-quyen");
    case "incomplete": redirect(`/tin-cua-toi/dang-tin/${encodeURIComponent(id)}?kiem_tra=1`);
    case "not_found": return "Không tìm thấy bản nháp. Có thể bạn đã gửi hoặc xóa nó.";
    case "duplicate": return "Bạn đã có một tin giống hệt: cùng địa chỉ, tiêu đề và mô tả. Nếu là phòng khác, bạn sửa tiêu đề hoặc mô tả cho rõ, ví dụ thêm số phòng.";
    case "too_many": return `Mỗi ngày gửi được tối đa ${SUBMIT_RULE.max} tin. Bản nháp vẫn còn, bạn gửi tiếp sau ${result.minutes < 60 ? `${result.minutes} phút` : `${Math.ceil(result.minutes / 60)} giờ`}.`;
    case "not_ready":
      refresh();
      return "Bạn cần xác nhận email và thêm số điện thoại trước.";
  }
}
