import type { AccountGateway, NewAccount } from "./ports";
import { isSignUpRole } from "./roles";

export const MAX_NAME_LENGTH = 100;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_EMAIL_LENGTH = 254;

/** Dữ liệu thô từ form: vai trò có thể là bất kỳ chuỗi nào. */
export type SignUpInput = Omit<NewAccount, "role"> & { role: string };

export type NewPasswordError = "required" | "too_short" | "too_long";

export type SignUpErrors = {
  role?: "invalid";
  fullName?: "required" | "too_long";
  email?: "required" | "invalid" | "taken";
  password?: NewPasswordError;
};

export type SignUpResult = { ok: true; email: string } | { ok: false; errors: SignUpErrors };

export const cleanFullName = (value: string) => value.trim().replace(/\s+/g, " ");

export function checkFullName(fullName: string): SignUpErrors["fullName"] {
  if (!fullName) return "required";
  return fullName.length > MAX_NAME_LENGTH ? "too_long" : undefined;
}

/** Nhận email đã bỏ khoảng trắng và viết thường. */
export function checkEmail(email: string): "required" | "invalid" | undefined {
  if (!email) return "required";
  return email.length > MAX_EMAIL_LENGTH || !/^[a-z0-9_'+-]+(\.[a-z0-9_'+-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(email) ? "invalid" : undefined;
}

export function checkNewPassword(password: string): NewPasswordError | undefined {
  if (!password) return "required";
  if (password.length < MIN_PASSWORD_LENGTH) return "too_short";
  return password.length > MAX_PASSWORD_LENGTH ? "too_long" : undefined;
}

function validate({ fullName, email, password }: Omit<NewAccount, "role">): SignUpErrors {
  const errors: SignUpErrors = {};
  const nameError = checkFullName(fullName);
  if (nameError) errors.fullName = nameError;
  const emailError = checkEmail(email);
  if (emailError) errors.email = emailError;
  const passwordError = checkNewPassword(password);
  if (passwordError) errors.password = passwordError;
  return errors;
}

export async function signUp(accounts: AccountGateway, input: SignUpInput): Promise<SignUpResult> {
  const { role } = input;
  const account = {
    fullName: cleanFullName(input.fullName),
    email: input.email.trim().toLowerCase(),
    // Giữ nguyên mật khẩu, kể cả khoảng trắng.
    password: input.password,
  };
  const errors = validate(account);
  if (!isSignUpRole(role)) return { ok: false, errors: { role: "invalid", ...errors } };
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  if ((await accounts.register({ ...account, role })) === "email_taken") return { ok: false, errors: { email: "taken" } };
  return { ok: true, email: account.email };
}
