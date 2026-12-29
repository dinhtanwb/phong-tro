"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { markSavedSeen, setSavedNote } from "@/core/listings/favorites";
import { getFavorites } from "@/server/container";
import { getCurrentUser } from "@/server/session";
import { unsaveListingAction } from "../save-actions";

/** Dùng cho tin không còn hiển thị: bỏ lưu rồi tải lại danh sách. Trả về câu báo lỗi, hoặc chuỗi trống nếu xong. */
export async function removeSavedAction(id: string): Promise<string> {
  const result = await unsaveListingAction(id);
  if (result === "sign_in") redirect("/dang-nhap?tiep=/tin-da-luu");
  if (result !== "done") return result.error;
  refresh();
  return "";
}

export async function markSavedSeenAction(): Promise<string> {
  let result;
  try {
    result = await markSavedSeen(getFavorites(), await getCurrentUser());
  } catch (error) {
    console.error("Ghi nhận đã xem thay đổi lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa ghi nhận được. Bạn thử lại sau ít phút.";
  }
  if (result === "sign_in") redirect("/dang-nhap?tiep=/tin-da-luu");
  // Dựng lại cả khung trang, để số thay đổi trong menu tài khoản cũng mất.
  refresh();
  return "";
}

export async function saveNoteAction(id: string, note: string): Promise<string> {
  let result;
  try {
    result = await setSavedNote(getFavorites(), await getCurrentUser(), String(id), String(note));
  } catch (error) {
    console.error("Lưu ghi chú lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa lưu được ghi chú. Bạn thử lại sau ít phút.";
  }
  if (result === "sign_in") redirect("/dang-nhap?tiep=/tin-da-luu");
  if (result === "not_found") return "Tin này không còn trong danh sách đã lưu.";
  refresh();
  return "";
}
