import { expect, test, vi } from "vitest";
import { lockAccount, MAX_LOCK_REASON_LENGTH } from "@/core/accounts/lock-account";
import type { MemberStore } from "@/core/accounts/ports";

const admin = { id: "ad", role: "admin" as const };
const others = [[null, "sign_in"], [{ id: "x", role: "renter" as const }, "wrong_role"], [{ id: "x", role: "landlord" as const }, "wrong_role"]] as const;

test("admin khóa được tài khoản, lý do bắt buộc và được dọn gọn", async () => {
  const members = { lock: vi.fn<MemberStore["lock"]>(async () => true) };
  expect(await lockAccount(members, admin, "an", " \r\n")).toBe("reason_required");
  expect(members.lock).not.toHaveBeenCalled();
  expect(await lockAccount(members, admin, "an", "  Lừa cọc. ")).toBe("locked");
  expect(members.lock).toHaveBeenCalledWith("ad", "an", "Lừa cọc.");
  await lockAccount(members, admin, "an", "a".repeat(MAX_LOCK_REASON_LENGTH + 1));
  expect(members.lock).toHaveBeenLastCalledWith("ad", "an", "a".repeat(MAX_LOCK_REASON_LENGTH));
  members.lock.mockResolvedValueOnce(false);
  expect(await lockAccount(members, admin, "an", "Lừa cọc")).toBe("not_found");
});

test.each(others)("người khác không khóa được %#", async (actor, result) => {
  const members = { lock: vi.fn<MemberStore["lock"]>(async () => true) };
  expect(await lockAccount(members, actor, "an", "Lừa cọc")).toBe(result);
  expect(members.lock).not.toHaveBeenCalled();
});
