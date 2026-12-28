import { expect, test, vi } from "vitest";
import type { AccountGateway, NewAccount } from "@/core/accounts/ports";
import { signUp } from "@/core/accounts/sign-up";

const valid: NewAccount = { fullName: "Trần Thị Bình", email: "binh@example.com", password: "12345678", role: "renter" };
const fake = (result: "created" | "email_taken" = "created") => ({ register: vi.fn<AccountGateway["register"]>(async () => result) });

test("chuẩn hóa họ tên và email, giữ nguyên mật khẩu", async () => {
  const accounts = fake();
  const result = await signUp(accounts, { fullName: "  Trần  Thị Bình ", email: " Binh@Example.COM ", password: " mật khẩu ", role: "landlord" });
  expect(result).toEqual({ ok: true, email: "binh@example.com" });
  expect(accounts.register).toHaveBeenCalledWith({ fullName: "Trần Thị Bình", email: "binh@example.com", password: " mật khẩu ", role: "landlord" });
});

test("báo lỗi mọi ô còn trống cùng lúc", async () => {
  const accounts = fake();
  expect(await signUp(accounts, { fullName: " ", email: "", password: "", role: "" })).toEqual({
    ok: false, errors: { role: "invalid", fullName: "required", email: "required", password: "required" },
  });
  expect(accounts.register).not.toHaveBeenCalled();
});

test.each([
  [{ email: "binh" }, { email: "invalid" }],
  [{ email: "binh@example" }, { email: "invalid" }],
  [{ email: "a b@example.com" }, { email: "invalid" }],
  [{ email: "binh..tran@example.com" }, { email: "invalid" }],
  [{ email: `${"a".repeat(250)}@example.com` }, { email: "invalid" }],
  [{ password: "1234567" }, { password: "too_short" }],
  [{ password: "a".repeat(129) }, { password: "too_long" }],
  [{ fullName: "a".repeat(101) }, { fullName: "too_long" }],
])("từ chối dữ liệu sai %#", async (change, errors) => {
  const accounts = fake();
  expect(await signUp(accounts, { ...valid, ...change })).toEqual({ ok: false, errors });
  expect(accounts.register).not.toHaveBeenCalled();
});

test.each(["", "admin", "ADMIN", "Renter", "chu_tro"])("không nhận vai trò %j", async (role) => {
  const accounts = fake();
  expect(await signUp(accounts, { ...valid, role })).toEqual({ ok: false, errors: { role: "invalid" } });
  expect(accounts.register).not.toHaveBeenCalled();
});

test("email đã có tài khoản thì báo tại ô email", async () => {
  expect(await signUp(fake("email_taken"), valid)).toEqual({ ok: false, errors: { email: "taken" } });
});
