"use server";

import { signUp, type SignUpErrors } from "@/core/accounts/sign-up";
import { sendVerification } from "@/core/accounts/verify-email";
import { getAccounts, getAccountStore, getMailer, getRateLimiter } from "@/server/container";
import { verifyEmailLink } from "@/server/links";
import { reportError } from "@/server/report-error";
import { limitVisitor } from "@/server/visitor";
import { readText } from "../read-text";

export interface SignUpState {
  /** Đổi sau mỗi lần gửi, để form biết khi nào cần đưa con trỏ tới ô sai. */
  attempt: number;
  values: { role: string; fullName: string; email: string };
  errors: SignUpErrors;
  failed?: boolean;
  /** Địa chỉ mạng này gửi quá nhiều: số phút phải chờ. */
  busyMinutes?: number;
  createdEmail?: string;
  /** Đã gửi được thư xác nhận chưa. */
  mailSent?: boolean;
}

/** Tài khoản đã tạo xong rồi, nên gửi thư lỗi cũng không coi là đăng ký lỗi. */
async function trySendVerification(email: string): Promise<boolean> {
  try {
    const deps = { store: getAccountStore(), mailer: getMailer(), limiter: getRateLimiter() };
    return (await sendVerification(deps, { email, emailVerified: false }, verifyEmailLink())).status === "sent";
  } catch (error) {
    reportError("Gửi thư xác nhận", error);
    return false;
  }
}

export async function signUpAction(previous: SignUpState, form: FormData): Promise<SignUpState> {
  const values = { role: readText(form, "vai_tro"), fullName: readText(form, "ho_ten"), email: readText(form, "email") };
  const state: SignUpState = { attempt: previous.attempt + 1, values, errors: {} };
  try {
    const busyMinutes = await limitVisitor("dang-ky");
    if (busyMinutes > 0) return { ...state, busyMinutes };
    const result = await signUp(getAccounts(), { ...values, password: readText(form, "mat_khau") });
    if (!result.ok) return { ...state, errors: result.errors };
    return { ...state, createdEmail: result.email, mailSent: await trySendVerification(result.email) };
  } catch (error) {
    reportError("Đăng ký", error);
    return { ...state, failed: true };
  }
}
