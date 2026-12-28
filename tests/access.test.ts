import { expect, test } from "vitest";
import { safeReturnPath } from "@/app/return-path";
import { checkAccess } from "@/core/accounts/access";

test("chưa đăng nhập thì phải đăng nhập, sai vai trò thì bị chặn", () => {
  expect(checkAccess(null, ["landlord"])).toBe("sign_in");
  expect(checkAccess({ role: "renter" }, ["landlord"])).toBe("wrong_role");
  expect(checkAccess({ role: "admin" }, ["landlord"])).toBe("wrong_role");
  expect(checkAccess({ role: "landlord" }, ["landlord"])).toBe("ok");
});

test.each([
  ["/tin-cua-toi", "/tin-cua-toi"],
  ["/?xem=ban_do", "/?xem=ban_do"],
  [undefined, "/"],
  [["/a", "/b"], "/"],
  ["tin-cua-toi", "/"],
  ["https://trang-gia.com", "/"],
  ["//trang-gia.com", "/"],
  ["/\\trang-gia.com", "/"],
  ["/\t/trang-gia.com", "/"],
  ["/.//trang-gia.com", "/"],
  ["javascript:alert(1)", "/"],
])("sau khi đăng nhập, %j dẫn về %j", (value, path) => {
  expect(safeReturnPath(value)).toBe(path);
});
