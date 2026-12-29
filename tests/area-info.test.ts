import { expect, test } from "vitest";
import { areaInfo } from "@/core/listings/area-info";
import { school } from "./fake-schools";

const deps = {
  schools: { all: () => [school("a", { latitude: 10, longitude: 106 }), school("b", { latitude: 11, longitude: 107 })], find: () => null },
  wards: { wardNames: () => ["Phường A", "Phường B"], codeOf: () => null },
  streets: { inWard: (ward: string) => (ward === "Phường A" ? ["Đường số 10", "Đường số 2", "An Dương"] : []) },
};

test("trả về tên đường của phường, xếp theo thứ tự tiếng Việt", () => {
  expect(areaInfo(deps, "Phường A")?.streets).toEqual(["An Dương", "Đường số 2", "Đường số 10"]);
  expect(areaInfo(deps, "Phường B")?.streets).toEqual([]);
  expect(areaInfo(deps, "Phường Lạ")).toBeNull();
});

test("mở bản đồ ở giữa các trường trong phường", () => {
  expect(areaInfo(deps, "Phường A")?.center).toEqual({ latitude: 10.5, longitude: 106.5 });
  expect(areaInfo(deps, "Phường B")?.center).toBeNull();
});
