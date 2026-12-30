"use server";

import { redirect } from "next/navigation";
import { signIn, type SignInErrors } from "@/core/accounts/sign-in";
import { getAccounts, getRateLimiter } from "@/server/container";
import { saveSession } from "@/server/session";
import { reportError } from "@/server/report-error";
import { limitVisitor } from "@/server/visitor";
import { readText } from "../read-text";
import { safeReturnPath } from "../return-path";

export interface SignInState {
  /** Đổi sau mỗi lần gửi, để form biết khi nào cần đưa con trỏ tới ô sai. */
  attempt: number;
  email: string;
  errors: SignInErrors;
  failed?: boolean;
  /** Địa chỉ mạng này gửi quá nhiều: số phút phải chờ. */
  busyMinutes?: number;
}

export async function signInAction(previous: SignInState, form: FormData): Promise<SignInState> {
  const email = readText(form, "email");
  const state: SignInState = { attempt: previous.attempt + 1, email, errors: {} };
  try {
    const busyMinutes = await limitVisitor("dang-nhap");
    if (busyMinutes > 0) return { ...state, busyMinutes };
    const result = await signIn({ sessions: getAccounts(), limiter: getRateLimiter() }, { email, password: readText(form, "mat_khau") });
    if (!result.ok) return { ...state, errors: result.errors };
    await saveSession(result.session);
  } catch (error) {
    reportError("Đăng nhập", error);
    return { ...state, failed: true };
  }
  // redirect hoạt động bằng cách ném lỗi, nên phải nằm ngoài try.
  redirect(safeReturnPath(readText(form, "tiep")));
}
