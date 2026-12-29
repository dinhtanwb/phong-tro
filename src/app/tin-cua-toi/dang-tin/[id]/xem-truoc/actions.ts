"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { submitDraft } from "@/core/listings/submit-draft";
import { getContainer, getDrafts } from "@/server/container";
import { getCurrentUser } from "@/server/session";

/** Trả về câu báo lỗi. Gửi được thì chuyển sang trang Tin của tôi. */
export async function submitDraftAction(id: string): Promise<string> {
  let result;
  try {
    const { listings, places, wards } = getContainer();
    const amenities = (await listings.findAmenities()).map(({ code }) => code);
    result = await submitDraft({ drafts: getDrafts(), places }, await getCurrentUser(), String(id), { wards: wards.wardNames(), amenities });
  } catch (error) {
    console.error("Gửi duyệt lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa gửi được. Bạn thử lại sau ít phút.";
  }
  switch (result.status) {
    case "sent": redirect("/tin-cua-toi?da_gui=1");
    case "sign_in": redirect("/dang-nhap?tiep=/tin-cua-toi");
    case "wrong_role": redirect("/khong-co-quyen");
    case "incomplete": redirect(`/tin-cua-toi/dang-tin/${encodeURIComponent(id)}?kiem_tra=1`);
    case "not_found": return "Không tìm thấy bản nháp. Có thể bạn đã gửi hoặc xóa nó.";
    case "not_ready":
      refresh();
      return "Bạn cần xác nhận email và thêm số điện thoại trước.";
  }
}
