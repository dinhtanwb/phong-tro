"use server";

import { signUp, type SignUpErrors } from "@/core/accounts/sign-up";
import { getAccounts } from "@/server/container";

export interface SignUpState {
  /** Đổi sau mỗi lần gửi, để form biết khi nào cần đưa con trỏ tới ô sai. */
  attempt: number;
  values: { role: string; fullName: string; email: string };
  errors: SignUpErrors;
  failed?: boolean;
  createdEmail?: string;
}

const readText = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

export async function signUpAction(previous: SignUpState, form: FormData): Promise<SignUpState> {
  const values = { role: readText(form, "vai_tro"), fullName: readText(form, "ho_ten"), email: readText(form, "email") };
  const state: SignUpState = { attempt: previous.attempt + 1, values, errors: {} };
  try {
    const result = await signUp(getAccounts(), { ...values, password: readText(form, "mat_khau") });
    return result.ok ? { ...state, createdEmail: result.email } : { ...state, errors: result.errors };
  } catch (error) {
    console.error("Đăng ký lỗi:", error instanceof Error ? error.message : "không rõ");
    return { ...state, failed: true };
  }
}
