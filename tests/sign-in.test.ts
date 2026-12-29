import { expect, test, vi } from "vitest";
import { AccountLockedError } from "@/core/accounts/lock-account";
import type { RateLimiter, Session, SessionGateway } from "@/core/accounts/ports";
import { signIn } from "@/core/accounts/sign-in";

const session: Session = { token: "chuoi-bi-mat", expiresAt: new Date("2030-01-01") };
const limits = (retryAt: Date | null = null) => ({
  take: vi.fn<RateLimiter["take"]>(async () => retryAt),
  clear: vi.fn<RateLimiter["clear"]>(async () => {}),
});
const fake = (result: Session | null = session) => ({
  open: vi.fn<SessionGateway["open"]>(async () => result),
  close: vi.fn<SessionGateway["close"]>(async () => {}),
  findUser: vi.fn<SessionGateway["findUser"]>(async () => null),
});

test("chuẩn hóa email, giữ nguyên mật khẩu", async () => {
  const sessions = fake();
  expect(await signIn({ sessions, limiter: limits() }, { email: " An@Example.COM ", password: " mật khẩu " })).toEqual({ ok: true, session });
  expect(sessions.open).toHaveBeenCalledWith("an@example.com", " mật khẩu ");
});

test("báo mọi ô còn trống cùng lúc", async () => {
  const sessions = fake();
  expect(await signIn({ sessions, limiter: limits() }, { email: " ", password: "" })).toEqual({ ok: false, errors: { email: "required", password: "required" } });
  expect(sessions.open).not.toHaveBeenCalled();
});

test("sai thông tin thì không nói rõ sai ô nào", async () => {
  expect(await signIn({ sessions: fake(null), limiter: limits() }, { email: "an@example.com", password: "12345678" })).toEqual({ ok: false, errors: { form: "wrong_credentials" } });
});

test("mật khẩu quá dài bị từ chối ngay", async () => {
  const sessions = fake();
  expect(await signIn({ sessions, limiter: limits() }, { email: "an@example.com", password: "a".repeat(129) })).toEqual({ ok: false, errors: { form: "wrong_credentials" } });
  expect(sessions.open).not.toHaveBeenCalled();
});

test("đang bị khóa thì không kiểm tra mật khẩu nữa, dù nhập đúng", async () => {
  const sessions = fake();
  const limiter = limits(new Date(Date.now() + 14.5 * 60_000));
  expect(await signIn({ sessions, limiter }, { email: "An@example.com", password: "12345678" })).toEqual({ ok: false, errors: { lockedMinutes: 15 } });
  expect(limiter.take).toHaveBeenCalledWith("mat-khau:an@example.com", { max: 5, minutes: 15 });
  expect(sessions.open).not.toHaveBeenCalled();
});

test("tài khoản bị khóa: báo lý do khi đúng mật khẩu, lỗi khác thì không nuốt mất", async () => {
  const sessions = fake();
  const limiter = limits();
  sessions.open.mockRejectedValueOnce(new AccountLockedError("Lừa cọc"));
  expect(await signIn({ sessions, limiter }, { email: "an@example.com", password: "12345678" })).toEqual({ ok: false, errors: { lockReason: "Lừa cọc" } });
  sessions.open.mockRejectedValueOnce(new Error("mất kết nối"));
  await expect(signIn({ sessions, limiter }, { email: "an@example.com", password: "12345678" })).rejects.toThrow("mất kết nối");
});

test("chỉ đếm lại từ đầu khi đăng nhập đúng", async () => {
  const limiter = limits();
  await signIn({ sessions: fake(null), limiter }, { email: "an@example.com", password: "12345678" });
  expect(limiter.clear).not.toHaveBeenCalled();
  await signIn({ sessions: fake(), limiter }, { email: "an@example.com", password: "12345678" });
  expect(limiter.clear).toHaveBeenCalledWith("mat-khau:an@example.com");
});
