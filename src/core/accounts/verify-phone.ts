import { checkAccess } from "./access";
import type { CurrentUser, MemberStore } from "./ports";

type Actor = Pick<CurrentUser, "id" | "role"> | null;

/**
 * Admin xác nhận đã nhận đúng mã, gửi từ đúng số này. `phone` là số admin đã thấy:
 * chủ trọ vừa đổi số thì không xác thực nhầm số mới. "not_found" khi số đã đổi hoặc đã xác thực rồi.
 */
export async function verifyPhone(members: Pick<MemberStore, "verifyPhone">, actor: Actor, id: string, phone: string): Promise<"done" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  return (await members.verifyPhone(actor.id, id, phone)) ? "done" : "not_found";
}

export async function unverifyPhone(members: Pick<MemberStore, "unverifyPhone">, actor: Actor, id: string): Promise<"done" | "not_found" | "sign_in" | "wrong_role"> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  return (await members.unverifyPhone(actor.id, id)) ? "done" : "not_found";
}
