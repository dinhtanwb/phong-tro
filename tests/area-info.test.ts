import { expect, test } from "vitest";
import { areaInfo } from "@/core/listings/area-info";
import { cleanDraft, draftPoint } from "@/core/listings/draft";
import { school } from "./fake-schools";

const deps = {
  schools: { all: () => [school("a", { latitude: 10, longitude: 106 }), school("b", { latitude: 11, longitude: 107 })], find: () => null },
  wards: { wardNames: () => ["Phường A", "Phường B"] },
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

test.each([
  ["10.7722", "106.6577", { latitude: 10.7722, longitude: 106.6577 }],
  ["8.6852", "106.6093", { latitude: 8.6852, longitude: 106.6093 }],
  ["21.0285", "105.8542", null],
  ["10.7722", "", null],
  ["abc", "106.6577", null],
])("vị trí ghim %s, %s", (latitude, longitude, point) => {
  expect(draftPoint(cleanDraft({ latitude, longitude }))).toEqual(point);
});
