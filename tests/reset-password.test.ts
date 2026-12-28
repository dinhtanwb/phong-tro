import { expect, test, vi } from "vitest";
import type { AccountStore, Mailer, RateLimiter } from "@/core/accounts/ports";
import { requestPasswordReset, resetPassword } from "@/core/accounts/reset-password";

const link = (code: string) => `https://vi-du.vn/dat-lai-mat-khau?ma=${code}`;
const fake = ({ code = "ma" as string | null, email = "an@example.com" as string | null, retryAt = null as Date | null } = {}) => ({
  store: {
    createCode: vi.fn<AccountStore["createCode"]>(async () => code),
    resetPassword: vi.fn<AccountStore["resetPassword"]>(async () => email),
  },
  mailer: { send: vi.fn<Mailer["send"]>(async () => {}) },
  limiter: { take: vi.fn<RateLimiter["take"]>(async () => retryAt), clear: vi.fn<RateLimiter["clear"]>(async () => {}) },
});

test("trả lời giống hệt nhau dù email có tài khoản hay không", async () => {
  for (const [code, sent] of [["ma", 1], [null, 0]] as const) {
    const deps = fake({ code });
    const result = await requestPasswordReset(deps, " An@Example.com ", link);
    expect(result.status).toBe("accepted");
    // Chưa đụng tới tài khoản nào trước khi trả lời.
    expect(deps.store.createCode).not.toHaveBeenCalled();
    if (result.status === "accepted") await result.deliver();
    expect(deps.mailer.send).toHaveBeenCalledTimes(sent);
    if (sent) expect(deps.mailer.send.mock.calls[0]![0]).toMatchObject({ to: "an@example.com", text: expect.stringContaining(link("ma")) });
  }
});

test("email sai hoặc yêu cầu quá nhiều thì không gửi", async () => {
  const deps = fake({ retryAt: new Date(Date.now() + 60_000) });
  expect(await requestPasswordReset(deps, "", link)).toEqual({ status: "invalid", error: "required" });
  expect(await requestPasswordReset(deps, "an", link)).toEqual({ status: "invalid", error: "invalid" });
  expect(await requestPasswordReset(deps, "an@example.com", link)).toEqual({ status: "limited", minutes: 1 });
});

test("đặt mật khẩu mới thì mở khóa đăng nhập", async () => {
  const deps = fake();
  expect(await resetPassword(deps, { code: "ma", password: "mat-khau-moi" })).toEqual({ status: "changed" });
  expect(deps.limiter.clear).toHaveBeenCalledWith("mat-khau:an@example.com");
});

test("mật khẩu quá ngắn không làm mất mã, mã sai thì báo", async () => {
  const deps = fake({ email: null });
  expect(await resetPassword(deps, { code: "ma", password: "ngan" })).toEqual({ status: "invalid", error: "too_short" });
  expect(deps.store.resetPassword).not.toHaveBeenCalled();
  expect(await resetPassword(deps, { code: "ma-sai", password: "mat-khau-moi" })).toEqual({ status: "invalid_code" });
});
