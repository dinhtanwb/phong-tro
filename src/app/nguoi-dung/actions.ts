"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { lockAccount, unlockAccount } from "@/core/accounts/lock-account";
import { unverifyPhone, verifyPhone } from "@/core/accounts/verify-phone";
import { getMembers } from "@/server/container";
import { getCurrentUser } from "@/server/session";
import { reportError } from "@/server/report-error";

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu đã khóa. */
export async function lockAccountAction(id: string, reason: string): Promise<string> {
  let result;
  try {
    result = await lockAccount(getMembers(), await getCurrentUser(), String(id), String(reason));
  } catch (error) {
    reportError("Khóa tài khoản", error);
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

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu đã mở khóa. */
export async function unlockAccountAction(id: string): Promise<string> {
  let result;
  try {
    result = await unlockAccount(getMembers(), await getCurrentUser(), String(id));
  } catch (error) {
    reportError("Mở khóa tài khoản", error);
    return "Chưa mở khóa được. Bạn thử lại sau ít phút.";
  }
  switch (result) {
    case "sign_in": redirect("/dang-nhap?tiep=/nguoi-dung");
    case "wrong_role": redirect("/khong-co-quyen");
    case "not_found": return "Tài khoản này không còn bị khóa, hoặc đã xóa. Bạn tải lại trang.";
  }
  refresh();
  return "";
}

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu xong. */
async function changePhone(run: () => ReturnType<typeof verifyPhone>, task: string): Promise<string> {
  let result;
  try {
    result = await run();
  } catch (error) {
    reportError(task, error);
    return "Chưa lưu được. Bạn thử lại sau ít phút.";
  }
  switch (result) {
    case "sign_in": redirect("/dang-nhap?tiep=/nguoi-dung");
    case "wrong_role": redirect("/khong-co-quyen");
    case "not_found": return "Người này vừa đổi số, hoặc số đã được xử lý. Bạn tải lại trang.";
  }
  refresh();
  return "";
}

export async function verifyPhoneAction(id: string, phone: string): Promise<string> {
  return changePhone(async () => verifyPhone(getMembers(), await getCurrentUser(), String(id), String(phone)), "Xác thực số điện thoại");
}

export async function unverifyPhoneAction(id: string): Promise<string> {
  return changePhone(async () => unverifyPhone(getMembers(), await getCurrentUser(), String(id)), "Gỡ xác thực số điện thoại");
}
