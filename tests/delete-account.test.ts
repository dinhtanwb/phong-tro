import { expect, test, vi } from "vitest";
import { deleteAccount } from "@/core/accounts/delete-account";
import type { RemoveImages } from "@/core/listings/ports";
import type { AccountStore, RateLimiter } from "@/core/accounts/ports";

const actor = { id: "an", email: "an@example.com", role: "landlord" as const };
const fake = ({ correct = true, retryAt = null as Date | null } = {}) => ({
  removeImages: vi.fn<RemoveImages>(async () => {}),
  store: {
    imageKeysOf: vi.fn<AccountStore["imageKeysOf"]>(async () => ["anh"]),
    deleteAccount: vi.fn<AccountStore["deleteAccount"]>(async () => correct),
  },
  limiter: { take: vi.fn<RateLimiter["take"]>(async () => retryAt), clear: vi.fn<RateLimiter["clear"]>(async () => {}) },
});

test("chỉ xóa tài khoản của người đang đăng nhập", async () => {
  const deps = fake();
  expect(await deleteAccount(deps, actor, "mat-khau")).toEqual({ status: "deleted" });
  expect(deps.store.deleteAccount).toHaveBeenCalledWith("an", "mat-khau");
  expect(deps.removeImages).toHaveBeenCalledWith(["anh"]);
});

test("sai mật khẩu thì báo tại ô mật khẩu", async () => {
  const deps = fake({ correct: false });
  expect(await deleteAccount(deps, actor, "sai")).toEqual({ status: "invalid", errors: { password: "wrong" } });
  expect(deps.removeImages).not.toHaveBeenCalled();
});

test("admin, người chưa đăng nhập, thiếu mật khẩu hoặc đang bị khóa thì không xóa", async () => {
  const deps = fake({ retryAt: new Date(Date.now() + 60_000) });
  expect(await deleteAccount(deps, { ...actor, role: "admin" }, "mat-khau")).toEqual({ status: "forbidden" });
  expect(await deleteAccount(deps, null, "mat-khau")).toEqual({ status: "signed_out" });
  expect(await deleteAccount(deps, actor, "")).toEqual({ status: "invalid", errors: { password: "required" } });
  expect(await deleteAccount(deps, actor, "mat-khau")).toEqual({ status: "invalid", errors: { lockedMinutes: 1 } });
  expect(deps.store.deleteAccount).not.toHaveBeenCalled();
});
