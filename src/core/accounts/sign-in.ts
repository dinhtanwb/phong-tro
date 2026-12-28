import type { SessionGateway, Session } from "./ports";
import { MAX_PASSWORD_LENGTH } from "./sign-up";

export interface SignInInput {
  email: string;
  password: string;
}

export type SignInErrors = {
  email?: "required";
  password?: "required";
  /** Không nói rõ sai email hay sai mật khẩu, để người lạ không dò được email nào có tài khoản. */
  form?: "wrong_credentials";
};

export type SignInResult = { ok: true; session: Session } | { ok: false; errors: SignInErrors };

export async function signIn(sessions: SessionGateway, input: SignInInput): Promise<SignInResult> {
  const email = input.email.trim().toLowerCase();
  const { password } = input;
  const errors: SignInErrors = {};
  if (!email) errors.email = "required";
  if (!password) errors.password = "required";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  // Không tài khoản nào có mật khẩu dài hơn mức này, nên khỏi tốn công băm.
  const session = password.length > MAX_PASSWORD_LENGTH ? null : await sessions.open(email, password);
  return session ? { ok: true, session } : { ok: false, errors: { form: "wrong_credentials" } };
}
