import type { AccountStore, CurrentUser, RateLimiter } from "./ports";
import { PASSWORD_RULE, passwordKey, takeAttempt } from "./rate-limit";
import { checkNewPassword, MAX_PASSWORD_LENGTH, type NewPasswordError } from "./sign-up";

export type ChangePasswordErrors = { current?: "required" | "wrong"; next?: NewPasswordError; lockedMinutes?: number };

export type ChangePasswordResult = { status: "changed" } | { status: "invalid"; errors: ChangePasswordErrors } | { status: "signed_out" };

/** Phải nhập lại mật khẩu đang dùng, để người mượn máy không chiếm được tài khoản. */
export async function changePassword(
  { store, limiter }: { store: Pick<AccountStore, "changePassword">; limiter: RateLimiter },
  actor: Pick<CurrentUser, "id" | "email"> | null,
  input: { current: string; next: string; sessionToken: string },
): Promise<ChangePasswordResult> {
  if (!actor) return { status: "signed_out" };
  const errors: ChangePasswordErrors = {};
  if (!input.current) errors.current = "required";
  else if (input.current.length > MAX_PASSWORD_LENGTH) errors.current = "wrong";
  const nextError = checkNewPassword(input.next);
  if (nextError) errors.next = nextError;
  if (Object.keys(errors).length > 0) return { status: "invalid", errors };

  const lockedMinutes = await takeAttempt(limiter, passwordKey(actor.email), PASSWORD_RULE);
  if (lockedMinutes > 0) return { status: "invalid", errors: { lockedMinutes } };
  if (!(await store.changePassword(actor.id, input))) return { status: "invalid", errors: { current: "wrong" } };
  await limiter.clear(passwordKey(actor.email));
  return { status: "changed" };
}
