import type { AccountStore, CurrentUser, RateLimiter } from "./ports";
import { PASSWORD_RULE, passwordKey, takeAttempt } from "./rate-limit";
import { MAX_PASSWORD_LENGTH } from "./sign-up";

export type DeleteAccountErrors = { password?: "required" | "wrong"; lockedMinutes?: number };

export type DeleteAccountResult = { status: "deleted" | "signed_out" | "forbidden" } | { status: "invalid"; errors: DeleteAccountErrors };

/** Xóa hẳn tài khoản của chính mình cùng mọi tin đã đăng, không khôi phục được. */
export async function deleteAccount(
  { store, limiter }: { store: Pick<AccountStore, "deleteAccount">; limiter: RateLimiter },
  actor: Pick<CurrentUser, "id" | "email" | "role"> | null,
  password: string,
): Promise<DeleteAccountResult> {
  if (!actor) return { status: "signed_out" };
  // Tránh việc admin cuối cùng tự xóa mình rồi không còn ai quản trị.
  if (actor.role === "admin") return { status: "forbidden" };
  if (!password) return { status: "invalid", errors: { password: "required" } };
  if (password.length > MAX_PASSWORD_LENGTH) return { status: "invalid", errors: { password: "wrong" } };

  const lockedMinutes = await takeAttempt(limiter, passwordKey(actor.email), PASSWORD_RULE);
  if (lockedMinutes > 0) return { status: "invalid", errors: { lockedMinutes } };
  if (!(await store.deleteAccount(actor.id, password))) return { status: "invalid", errors: { password: "wrong" } };
  await limiter.clear(passwordKey(actor.email));
  return { status: "deleted" };
}
