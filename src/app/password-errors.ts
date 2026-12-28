import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, type NewPasswordError } from "@/core/accounts/sign-up";

export const newPasswordHint = `Ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`;

export const newPasswordErrors: Record<NewPasswordError, string> = {
  required: "Bạn chưa nhập mật khẩu.",
  too_short: `Mật khẩu cần ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`,
  too_long: `Mật khẩu dài tối đa ${MAX_PASSWORD_LENGTH} ký tự.`,
};
