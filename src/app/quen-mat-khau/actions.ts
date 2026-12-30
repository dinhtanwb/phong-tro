"use server";

import { after } from "next/server";
import { requestPasswordReset } from "@/core/accounts/reset-password";
import { getAccountStore, getMailer, getRateLimiter } from "@/server/container";
import { resetPasswordLink } from "@/server/links";
import { reportError } from "@/server/report-error";
import { limitVisitor } from "@/server/visitor";
import { readText } from "../read-text";

export interface ForgotState {
  attempt: number;
  email: string;
  error?: "required" | "invalid";
  limitedMinutes?: number;
  /** Địa chỉ mạng này gửi quá nhiều: số phút phải chờ. */
  busyMinutes?: number;
  outcome?: "accepted" | "failed";
}

const logError = (error: unknown) => reportError("Gửi thư đặt lại mật khẩu", error);

export async function forgotPasswordAction(previous: ForgotState, form: FormData): Promise<ForgotState> {
  const email = readText(form, "email");
  const state: ForgotState = { attempt: previous.attempt + 1, email };
  try {
    const busyMinutes = await limitVisitor("quen-mat-khau");
    if (busyMinutes > 0) return { ...state, busyMinutes };
    const deps = { store: getAccountStore(), mailer: getMailer(), limiter: getRateLimiter() };
    const result = await requestPasswordReset(deps, email, resetPasswordLink());
    if (result.status === "invalid") return { ...state, error: result.error };
    if (result.status === "limited") return { ...state, limitedMinutes: result.minutes };
    after(() => result.deliver().catch(logError));
    return { ...state, outcome: "accepted" };
  } catch (error) {
    logError(error);
    return { ...state, outcome: "failed" };
  }
}
