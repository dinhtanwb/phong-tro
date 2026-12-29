import { AccountLockedError } from "./lock-account";
import type { RateLimiter, Session, SessionGateway } from "./ports";
import { PASSWORD_RULE, passwordKey, takeAttempt } from "./rate-limit";
import { MAX_EMAIL_LENGTH, MAX_PASSWORD_LENGTH } from "./sign-up";

export interface SignInInput {
  email: string;
  password: string;
}

export type SignInErrors = {
  email?: "required";
  password?: "required";
  /** Không nói rõ sai email hay sai mật khẩu, để người lạ không dò được email nào có tài khoản. */
  form?: "wrong_credentials";
  /** Nhập sai quá nhiều lần: số phút phải chờ. */
  lockedMinutes?: number;
  /** Admin đã khóa tài khoản: lý do. Chỉ báo khi đúng mật khẩu, để người lạ không dò được tài khoản nào bị khóa. */
  lockReason?: string;
};

export type SignInResult = { ok: true; session: Session } | { ok: false; errors: SignInErrors };

export async function signIn(
  { sessions, limiter }: { sessions: SessionGateway; limiter: RateLimiter },
  input: SignInInput,
): Promise<SignInResult> {
  const email = input.email.trim().toLowerCase();
  const { password } = input;
  const errors: SignInErrors = {};
  if (!email) errors.email = "required";
  if (!password) errors.password = "required";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  // Không tài khoản nào có email hay mật khẩu dài hơn mức này, nên khỏi tốn công kiểm tra.
  if (email.length > MAX_EMAIL_LENGTH || password.length > MAX_PASSWORD_LENGTH) return { ok: false, errors: { form: "wrong_credentials" } };

  const lockedMinutes = await takeAttempt(limiter, passwordKey(email), PASSWORD_RULE);
  if (lockedMinutes > 0) return { ok: false, errors: { lockedMinutes } };
  let session;
  try {
    session = await sessions.open(email, password);
  } catch (error) {
    if (!(error instanceof AccountLockedError)) throw error;
    await limiter.clear(passwordKey(email));
    return { ok: false, errors: { lockReason: error.reason } };
  }
  if (!session) return { ok: false, errors: { form: "wrong_credentials" } };
  await limiter.clear(passwordKey(email));
  return { ok: true, session };
}
