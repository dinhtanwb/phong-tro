"use server";

import { redirect } from "next/navigation";
import { closeReports, type CloseReportsResult } from "@/core/listings/close-reports";
import { getReports } from "@/server/container";
import { getCurrentUser } from "@/server/session";

const errorTexts: Record<Exclude<CloseReportsResult, "closed" | "sign_in" | "wrong_role">, string> = {
  outcome_required: "Bạn chọn một kết quả.",
  not_found: "Các báo cáo này đã được đóng. Bạn tải lại trang.",
};

/** `ids` là các báo cáo đang hiện trên màn hình. Trả về câu báo lỗi. Đóng được thì tải lại danh sách. */
export async function closeReportsAction(ids: string[], input: { outcome: string; note: string }): Promise<string> {
  let result;
  try {
    // Dữ liệu từ trình duyệt có thể bị sửa, nên ép về chữ rồi mới kiểm tra.
    result = await closeReports(getReports(), await getCurrentUser(), Array.isArray(ids) ? ids.map(String) : [], { outcome: String(input?.outcome), note: String(input?.note ?? "") });
  } catch (error) {
    console.error("Đóng báo cáo lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa đóng được. Bạn thử lại sau ít phút.";
  }
  if (result === "sign_in") redirect("/dang-nhap?tiep=/xu-ly-bao-cao");
  if (result === "wrong_role") redirect("/khong-co-quyen");
  if (result === "closed") redirect("/xu-ly-bao-cao?da_dong=1");
  return errorTexts[result];
}
