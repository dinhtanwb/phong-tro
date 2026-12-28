import { expect, test, vi } from "vitest";
import { deleteAccount } from "@/core/accounts/delete-account";
import type { AccountStore, RateLimiter } from "@/core/accounts/ports";

const actor = { id: "an", email: "an@example.com", role: "landlord" as const };
const fake = ({ correct = true, retryAt = null as Date | null } = {}) => ({
  store: { deleteAccount: vi.fn<AccountStore["deleteAccount"]>(async () => correct) },
  limiter: { take: vi.fn<RateLimiter["take"]>(async () => retryAt), clear: vi.fn<RateLimiter["clear"]>(async () => {}) },
});

test("chỉ xóa tài khoản của người đang đăng nhập", async () => {
  const deps = fake();
  expect(await deleteAccount(deps, actor, "mat-khau")).toEqual({ status: "deleted" });
  expect(deps.store.deleteAccount).toHaveBeenCalledWith("an", "mat-khau");
});

test("sai mật khẩu thì báo tại ô mật khẩu", async () => {
  expect(await deleteAccount(fake({ correct: false }), actor, "sai")).toEqual({ status: "invalid", errors: { password: "wrong" } });
});

test("admin, người chưa đăng nhập, thiếu mật khẩu hoặc đang bị khóa thì không xóa", async () => {
  const deps = fake({ retryAt: new Date(Date.now() + 60_000) });
  expect(await deleteAccount(deps, { ...actor, role: "admin" }, "mat-khau")).toEqual({ status: "forbidden" });
  expect(await deleteAccount(deps, null, "mat-khau")).toEqual({ status: "signed_out" });
  expect(await deleteAccount(deps, actor, "")).toEqual({ status: "invalid", errors: { password: "required" } });
  expect(await deleteAccount(deps, actor, "mat-khau")).toEqual({ status: "invalid", errors: { lockedMinutes: 1 } });
  expect(deps.store.deleteAccount).not.toHaveBeenCalled();
});
