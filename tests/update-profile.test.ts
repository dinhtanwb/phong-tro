import { expect, test, vi } from "vitest";
import type { AccountStore } from "@/core/accounts/ports";
import { updateProfile } from "@/core/accounts/update-profile";

const fake = () => ({ updateProfile: vi.fn<AccountStore["updateProfile"]>(async () => {}) });
const actor = { id: "an" };

test("chuẩn hóa họ tên và số điện thoại, chỉ sửa hồ sơ của người đang đăng nhập", async () => {
  const store = fake();
  expect(await updateProfile(store, actor, { fullName: " Trần  An ", phone: "+84 901 234 567" }))
    .toEqual({ status: "saved", fullName: "Trần An", phone: "0901234567" });
  expect(store.updateProfile).toHaveBeenCalledWith("an", { fullName: "Trần An", phone: "0901234567" });
});

test("được để trống số điện thoại", async () => {
  expect(await updateProfile(fake(), actor, { fullName: "An", phone: "  " })).toMatchObject({ status: "saved", phone: null });
});

test("dữ liệu sai hoặc chưa đăng nhập thì không lưu", async () => {
  const store = fake();
  expect(await updateProfile(store, actor, { fullName: " ", phone: "123" })).toEqual({ status: "invalid", errors: { fullName: "required", phone: "invalid" } });
  expect(await updateProfile(store, null, { fullName: "An", phone: "" })).toEqual({ status: "signed_out" });
  expect(store.updateProfile).not.toHaveBeenCalled();
});
