import type { CurrentUser } from "./ports";
import type { UserRole } from "./roles";

/** Người này có được vào phần chỉ dành cho các vai trò `allowed` không. */
export function checkAccess(user: Pick<CurrentUser, "role"> | null, allowed: readonly UserRole[]): "ok" | "sign_in" | "wrong_role" {
  if (!user) return "sign_in";
  return allowed.includes(user.role) ? "ok" : "wrong_role";
}
