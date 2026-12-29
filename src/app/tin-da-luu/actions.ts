"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { unsaveListingAction } from "../save-actions";

/** Dùng cho tin không còn hiển thị: bỏ lưu rồi tải lại danh sách. Trả về câu báo lỗi, hoặc chuỗi trống nếu xong. */
export async function removeSavedAction(id: string): Promise<string> {
  const result = await unsaveListingAction(id);
  if (result === "sign_in") redirect("/dang-nhap?tiep=/tin-da-luu");
  if (result !== "done") return result.error;
  refresh();
  return "";
}
