"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { changePassword, type ChangePasswordErrors } from "@/core/accounts/change-password";
import { deleteAccount, type DeleteAccountErrors } from "@/core/accounts/delete-account";
import { updateProfile, type ProfileErrors } from "@/core/accounts/update-profile";
import { sendVerification } from "@/core/accounts/verify-email";
import { getAccountStore, getMailer, getRateLimiter, removeImages } from "@/server/container";
import { verifyEmailLink } from "@/server/links";
import { endSession, getCurrentUser, getSessionToken } from "@/server/session";
import { readText } from "../read-text";

const SIGN_IN = "/dang-nhap?tiep=/tai-khoan";

const logError = (task: string, error: unknown) => console.error(`${task} lỗi:`, error instanceof Error ? error.message : "không rõ");

export interface ProfileState {
  attempt: number;
  values: { fullName: string; phone: string };
  errors: ProfileErrors;
  outcome?: "saved" | "failed";
}

export async function updateProfileAction(previous: ProfileState, form: FormData): Promise<ProfileState> {
  const values = { fullName: readText(form, "ho_ten"), phone: readText(form, "dien_thoai") };
  const state: ProfileState = { attempt: previous.attempt + 1, values, errors: {} };
  let result;
  try {
    result = await updateProfile(getAccountStore(), await getCurrentUser(), values);
  } catch (error) {
    logError("Sửa hồ sơ", error);
    return { ...state, outcome: "failed" };
  }
  if (result.status === "signed_out") redirect(SIGN_IN);
  if (result.status === "invalid") return { ...state, errors: result.errors };
  // Để avatar trên đầu trang đổi theo tên mới.
  refresh();
  return { ...state, values: { fullName: result.fullName, phone: result.phone ?? "" }, outcome: "saved" };
}

export interface PasswordState {
  attempt: number;
  errors: ChangePasswordErrors;
  outcome?: "changed" | "failed";
}

export async function changePasswordAction(previous: PasswordState, form: FormData): Promise<PasswordState> {
  const state: PasswordState = { attempt: previous.attempt + 1, errors: {} };
  let result;
  try {
    result = await changePassword({ store: getAccountStore(), limiter: getRateLimiter() }, await getCurrentUser(), {
      current: readText(form, "mat_khau_cu"),
      next: readText(form, "mat_khau_moi"),
      sessionToken: await getSessionToken(),
    });
  } catch (error) {
    logError("Đổi mật khẩu", error);
    return { ...state, outcome: "failed" };
  }
  if (result.status === "signed_out") redirect(SIGN_IN);
  return result.status === "invalid" ? { ...state, errors: result.errors } : { ...state, outcome: "changed" };
}

/** Trả về câu thông báo để hiện ngay dưới nút. */
export async function sendVerificationAction(): Promise<string> {
  let result;
  try {
    result = await sendVerification({ store: getAccountStore(), mailer: getMailer(), limiter: getRateLimiter() }, await getCurrentUser(), verifyEmailLink());
  } catch (error) {
    logError("Gửi thư xác nhận", error);
    return "Chưa gửi được thư. Bạn thử lại sau ít phút.";
  }
  if (result.status === "signed_out") redirect(SIGN_IN);
  if (result.status === "limited") return `Bạn đã yêu cầu nhiều lần. Thử lại sau ${result.minutes} phút.`;
  return result.status === "sent" ? "Đã gửi. Liên kết trong các thư cũ không còn dùng được." : "Email đã được xác nhận, bạn tải lại trang.";
}

export interface DeleteState {
  attempt: number;
  errors: DeleteAccountErrors;
  failed?: boolean;
}

export async function deleteAccountAction(previous: DeleteState, form: FormData): Promise<DeleteState> {
  const state: DeleteState = { attempt: previous.attempt + 1, errors: {} };
  let result;
  try {
    result = await deleteAccount({ store: getAccountStore(), limiter: getRateLimiter(), removeImages }, await getCurrentUser(), readText(form, "mat_khau_xoa"));
  } catch (error) {
    logError("Xóa tài khoản", error);
    return { ...state, failed: true };
  }
  if (result.status === "signed_out") redirect(SIGN_IN);
  if (result.status === "forbidden") redirect("/khong-co-quyen");
  if (result.status === "invalid") return { ...state, errors: result.errors };
  await endSession();
  redirect("/da-xoa-tai-khoan");
}
