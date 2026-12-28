import { expect, test } from "vitest";
import { areaInfo } from "@/core/listings/area-info";

const deps = {
  wards: { wardNames: () => ["Phường A", "Phường B"] },
  streets: { inWard: (ward: string) => (ward === "Phường A" ? ["Đường số 10", "Đường số 2", "An Dương"] : []) },
};

test("trả về tên đường của phường, xếp theo thứ tự tiếng Việt", () => {
  expect(areaInfo(deps, "Phường A")?.streets).toEqual(["An Dương", "Đường số 2", "Đường số 10"]);
  expect(areaInfo(deps, "Phường B")?.streets).toEqual([]);
  expect(areaInfo(deps, "Phường Lạ")).toBeNull();
});
