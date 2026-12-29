"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { lockAccount } from "@/core/accounts/lock-account";
import { getMembers } from "@/server/container";
import { getCurrentUser } from "@/server/session";

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu đã khóa. */
export async function lockAccountAction(id: string, reason: string): Promise<string> {
  let result;
  try {
    result = await lockAccount(getMembers(), await getCurrentUser(), String(id), String(reason));
  } catch (error) {
    console.error("Khóa tài khoản lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa khóa được. Bạn thử lại sau ít phút.";
  }
  switch (result) {
    case "sign_in": redirect("/dang-nhap?tiep=/nguoi-dung");
    case "wrong_role": redirect("/khong-co-quyen");
    case "reason_required": return "Bạn cần ghi lý do.";
    case "not_found": return "Tài khoản này đã bị khóa, đã xóa hoặc là quản trị. Bạn tải lại trang.";
  }
  refresh();
  return "";
}
