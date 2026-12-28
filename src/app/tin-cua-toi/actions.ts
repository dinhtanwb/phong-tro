"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { removeDraft } from "@/core/listings/remove-draft";
import { getDrafts, removeImages } from "@/server/container";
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
