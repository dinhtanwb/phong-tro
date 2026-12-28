"use server";

import { after } from "next/server";
import { requestPasswordReset } from "@/core/accounts/reset-password";
import { getAccountStore, getMailer, getRateLimiter } from "@/server/container";
import { resetPasswordLink } from "@/server/links";
import { readText } from "../read-text";

export interface ForgotState {
  attempt: number;
  email: string;
  error?: "required" | "invalid";
  limitedMinutes?: number;
  outcome?: "accepted" | "failed";
}

const logError = (error: unknown) => console.error("Gửi thư đặt lại mật khẩu lỗi:", error instanceof Error ? error.message : "không rõ");

export async function forgotPasswordAction(previous: ForgotState, form: FormData): Promise<ForgotState> {
  const email = readText(form, "email");
  const state: ForgotState = { attempt: previous.attempt + 1, email };
  try {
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
