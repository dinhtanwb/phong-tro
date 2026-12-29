import { cleanText } from "../listings/draft";
import { checkAccess } from "./access";
import type { CurrentUser, MemberStore } from "./ports";

export const MAX_LOCK_REASON_LENGTH = 500;

/** Đăng nhập đúng mật khẩu nhưng tài khoản đang bị khóa. */
export class AccountLockedError extends Error {
  constructor(readonly reason: string) {
    super("Tài khoản đang bị khóa");
  }
}

type Actor = Pick<CurrentUser, "id" | "role"> | null;

/**
 * Khóa thì người đó bị đăng xuất khỏi mọi thiết bị, không đăng nhập lại được, và tin của họ không hiện với người thuê.
 * "not_found" khi đã khóa rồi, hoặc là tài khoản admin: không ai khóa được admin, kể cả chính mình.
 */
export async function lockAccount(
  members: Pick<MemberStore, "lock">, actor: Actor, id: string, rawReason: string,
): Promise<"locked" | "reason_required" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  const reason = cleanText(rawReason, MAX_LOCK_REASON_LENGTH);
  if (!reason) return "reason_required";
  return (await members.lock(actor.id, id, reason)) ? "locked" : "not_found";
}

/** Mở khóa: đăng nhập lại được, và tin của họ hiện lại đúng trạng thái như trước khi khóa. */
export async function unlockAccount(
  members: Pick<MemberStore, "unlock">, actor: Actor, id: string,
): Promise<"unlocked" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  return (await members.unlock(actor.id, id)) ? "unlocked" : "not_found";
}
