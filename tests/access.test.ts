import { expect, test } from "vitest";
import { linksFor } from "@/app/private-pages";
import { safeReturnPath } from "@/app/return-path";
import { checkAccess } from "@/core/accounts/access";
import type { UserRole } from "@/core/accounts/roles";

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

test("menu chỉ hiện trang mà vai trò đó vào được", () => {
  const hrefs = (role: UserRole) => linksFor(role).map(({ href }) => href);
  for (const role of ["renter", "landlord", "admin"] as const) expect(hrefs(role)).toEqual(expect.arrayContaining(["/tin-da-luu", "/bo-loc-da-luu", "/bao-cao-da-gui"]));
  expect(hrefs("landlord")).toContain("/tin-cua-toi");
  expect(hrefs("renter")).not.toContain("/tin-cua-toi");
  expect(hrefs("admin")).toContain("/tin-cua-toi");
  for (const page of ["/tong-quan", "/duyet-tin", "/xu-ly-bao-cao", "/quan-ly-tin", "/nguoi-dung", "/thong-ke", "/nhat-ky"]) {
    expect(hrefs("admin")).toContain(page);
    expect([...hrefs("landlord"), ...hrefs("renter")]).not.toContain(page);
  }
});
