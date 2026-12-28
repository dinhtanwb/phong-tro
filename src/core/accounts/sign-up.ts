import type { AccountGateway, NewAccount } from "./ports";

export const MAX_NAME_LENGTH = 100;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
const MAX_EMAIL_LENGTH = 254;

export type SignUpErrors = {
  fullName?: "required" | "too_long";
  email?: "required" | "invalid" | "taken";
  password?: "required" | "too_short" | "too_long";
};

export type SignUpResult = { ok: true; email: string } | { ok: false; errors: SignUpErrors };

function validate({ fullName, email, password }: NewAccount): SignUpErrors {
  const errors: SignUpErrors = {};
  if (!fullName) errors.fullName = "required";
  else if (fullName.length > MAX_NAME_LENGTH) errors.fullName = "too_long";
  if (!email) errors.email = "required";
  else if (email.length > MAX_EMAIL_LENGTH || !/^[a-z0-9_'+-]+(\.[a-z0-9_'+-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(email)) errors.email = "invalid";
  if (!password) errors.password = "required";
  else if (password.length < MIN_PASSWORD_LENGTH) errors.password = "too_short";
  else if (password.length > MAX_PASSWORD_LENGTH) errors.password = "too_long";
  return errors;
}

export async function signUp(accounts: AccountGateway, input: NewAccount): Promise<SignUpResult> {
  const account: NewAccount = {
    fullName: input.fullName.trim().replace(/\s+/g, " "),
    email: input.email.trim().toLowerCase(),
    // Giữ nguyên mật khẩu, kể cả khoảng trắng.
    password: input.password,
  };
  const errors = validate(account);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  if ((await accounts.register(account)) === "email_taken") return { ok: false, errors: { email: "taken" } };
  return { ok: true, email: account.email };
}
