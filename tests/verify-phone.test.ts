import { afterEach, expect, test, vi } from "vitest";
import { unverifyPhone, verifyPhone } from "@/core/accounts/verify-phone";
import { phoneCode, verifyPhoneNumber } from "@/server/phone-code";

vi.mock("server-only", () => ({}));
afterEach(() => vi.unstubAllEnvs());

test("chỉ admin xác thực được số, kể cả số của chính mình", async () => {
  const members = { verifyPhone: vi.fn(async () => true), unverifyPhone: vi.fn(async () => true) };
  const landlord = { id: "a", role: "landlord" as const };
  expect(await verifyPhone(members, null, "a", "0901234567")).toBe("sign_in");
  expect(await verifyPhone(members, landlord, "a", "0901234567")).toBe("wrong_role");
  expect(await unverifyPhone(members, landlord, "a")).toBe("wrong_role");
  expect(members.verifyPhone).not.toHaveBeenCalled();
  expect(members.unverifyPhone).not.toHaveBeenCalled();
  expect(await verifyPhone(members, { id: "ad", role: "admin" }, "a", "0901234567")).toBe("done");
  expect(members.verifyPhone).toHaveBeenCalledWith("ad", "a", "0901234567");
});

test("mã gồm 6 số, riêng cho từng người và từng số", () => {
  vi.stubEnv("AUTH_SECRET", "bi-mat");
  const code = phoneCode("a", "0901234567");
  expect(code).toMatch(/^\d{6}$/);
  expect(phoneCode("a", "0901234567")).toBe(code);
  expect(phoneCode("b", "0901234567")).not.toBe(code);
  expect(phoneCode("a", "0901234568")).not.toBe(code);
});

test("chưa cài số của admin thì không mở việc xác thực", () => {
  vi.stubEnv("VERIFY_PHONE", "");
  expect(verifyPhoneNumber()).toBeNull();
  vi.stubEnv("VERIFY_PHONE", "+84 901 234 567");
  expect(verifyPhoneNumber()).toBe("0901234567");
});
