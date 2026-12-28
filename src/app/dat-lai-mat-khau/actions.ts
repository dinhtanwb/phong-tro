"use server";

import { resetPassword, type ResetPasswordResult } from "@/core/accounts/reset-password";
import { getAccountStore, getRateLimiter } from "@/server/container";
import { readText } from "../read-text";

export interface ResetState {
  attempt: number;
  result?: ResetPasswordResult | { status: "failed" };
}

export async function resetPasswordAction(previous: ResetState, form: FormData): Promise<ResetState> {
  const attempt = previous.attempt + 1;
  try {
    const deps = { store: getAccountStore(), limiter: getRateLimiter() };
    return { attempt, result: await resetPassword(deps, { code: readText(form, "ma"), password: readText(form, "mat_khau_moi") }) };
  } catch (error) {
    console.error("Đặt lại mật khẩu lỗi:", error instanceof Error ? error.message : "không rõ");
    return { attempt, result: { status: "failed" } };
  }
}
