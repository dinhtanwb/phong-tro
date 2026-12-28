import { expect, test, vi } from "vitest";
import type { AccountStore, Mailer, RateLimiter } from "@/core/accounts/ports";
import { sendVerification } from "@/core/accounts/verify-email";

const actor = { email: "an@example.com", emailVerified: false };
const link = (code: string) => `https://vi-du.vn/xac-nhan-email?ma=${code}`;
const fake = (retryAt: Date | null = null) => ({
  store: { createCode: vi.fn<AccountStore["createCode"]>(async () => "ma-bi-mat") },
  mailer: { send: vi.fn<Mailer["send"]>(async () => {}) },
  limiter: { take: vi.fn<RateLimiter["take"]>(async () => retryAt), clear: vi.fn<RateLimiter["clear"]>(async () => {}) },
});

test("gửi liên kết xác nhận tới đúng email", async () => {
  const deps = fake();
  expect(await sendVerification(deps, actor, link)).toEqual({ status: "sent" });
  expect(deps.store.createCode).toHaveBeenCalledWith("verify_email", "an@example.com", 24 * 60);
  const [message] = deps.mailer.send.mock.calls[0]!;
  expect(message.to).toBe("an@example.com");
  expect(message.text).toContain("https://vi-du.vn/xac-nhan-email?ma=ma-bi-mat");
});

test("không gửi khi đã xác nhận, gửi quá nhiều hoặc chưa đăng nhập", async () => {
  const deps = fake(new Date(Date.now() + 5 * 60_000));
  expect(await sendVerification(deps, { ...actor, emailVerified: true }, link)).toEqual({ status: "already_verified" });
  expect(await sendVerification(deps, actor, link)).toEqual({ status: "limited", minutes: 5 });
  expect(await sendVerification(deps, null, link)).toEqual({ status: "signed_out" });
  expect(deps.mailer.send).not.toHaveBeenCalled();
});
