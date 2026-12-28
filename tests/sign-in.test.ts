import { expect, test, vi } from "vitest";
import type { Session, SessionGateway } from "@/core/accounts/ports";
import { signIn } from "@/core/accounts/sign-in";

const session: Session = { token: "chuoi-bi-mat", expiresAt: new Date("2030-01-01") };
const fake = (result: Session | null = session) => ({
  open: vi.fn<SessionGateway["open"]>(async () => result),
  close: vi.fn<SessionGateway["close"]>(async () => {}),
  findUser: vi.fn<SessionGateway["findUser"]>(async () => null),
});

test("chuẩn hóa email, giữ nguyên mật khẩu", async () => {
  const sessions = fake();
  expect(await signIn(sessions, { email: " An@Example.COM ", password: " mật khẩu " })).toEqual({ ok: true, session });
  expect(sessions.open).toHaveBeenCalledWith("an@example.com", " mật khẩu ");
});

test("báo mọi ô còn trống cùng lúc", async () => {
  const sessions = fake();
  expect(await signIn(sessions, { email: " ", password: "" })).toEqual({ ok: false, errors: { email: "required", password: "required" } });
  expect(sessions.open).not.toHaveBeenCalled();
});

test("sai thông tin thì không nói rõ sai ô nào", async () => {
  expect(await signIn(fake(null), { email: "an@example.com", password: "12345678" })).toEqual({ ok: false, errors: { form: "wrong_credentials" } });
});

test("mật khẩu quá dài bị từ chối ngay", async () => {
  const sessions = fake();
  expect(await signIn(sessions, { email: "an@example.com", password: "a".repeat(129) })).toEqual({ ok: false, errors: { form: "wrong_credentials" } });
  expect(sessions.open).not.toHaveBeenCalled();
});
