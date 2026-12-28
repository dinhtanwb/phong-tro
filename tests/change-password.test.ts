import { expect, test, vi } from "vitest";
import { changePassword } from "@/core/accounts/change-password";
import type { AccountStore, RateLimiter } from "@/core/accounts/ports";

const actor = { id: "an", email: "an@example.com" };
const input = { current: "mat-khau-cu", next: "mat-khau-moi", sessionToken: "phien" };
const fake = ({ correct = true, retryAt = null as Date | null } = {}) => ({
  store: { changePassword: vi.fn<AccountStore["changePassword"]>(async () => correct) },
  limiter: { take: vi.fn<RateLimiter["take"]>(async () => retryAt), clear: vi.fn<RateLimiter["clear"]>(async () => {}) },
});

test("đổi mật khẩu của chính người đang đăng nhập", async () => {
  const deps = fake();
  expect(await changePassword(deps, actor, input)).toEqual({ status: "changed" });
  expect(deps.store.changePassword).toHaveBeenCalledWith("an", input);
  expect(deps.limiter.clear).toHaveBeenCalledWith("mat-khau:an@example.com");
});

test("sai mật khẩu đang dùng thì tính là một lần nhập sai", async () => {
  const deps = fake({ correct: false });
  expect(await changePassword(deps, actor, input)).toEqual({ status: "invalid", errors: { current: "wrong" } });
  expect(deps.limiter.take).toHaveBeenCalledOnce();
  expect(deps.limiter.clear).not.toHaveBeenCalled();
});

test("dữ liệu sai, bị khóa hoặc chưa đăng nhập thì không đổi", async () => {
  const deps = fake({ retryAt: new Date(Date.now() + 60_000) });
  expect(await changePassword(deps, actor, { ...input, current: "", next: "ngan" })).toEqual({ status: "invalid", errors: { current: "required", next: "too_short" } });
  expect(await changePassword(deps, actor, input)).toEqual({ status: "invalid", errors: { lockedMinutes: 1 } });
  expect(await changePassword(deps, null, input)).toEqual({ status: "signed_out" });
  expect(deps.store.changePassword).not.toHaveBeenCalled();
});
