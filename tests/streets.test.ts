import { expect, test } from "vitest";
import { NO_FILTERS, withSchool } from "@/core/listings/listing-filters";
import { groupStreets, streetName } from "@/core/listings/streets";
import { withArea } from "@/core/listings/with-area";
import { school } from "./fake-schools";

test.each([["Đường Lý Thường Kiệt", "Lý Thường Kiệt"], ["Võ Văn Ngân", "Võ Văn Ngân"], ["Đường số 5", "Đường số 5"], ["Đường Quốc lộ 1", "Quốc lộ 1"], ["Đường 3 Tháng 2", "Đường 3 Tháng 2"]])(
  "tên đường %s", (street, name) => expect(streetName(street)).toBe(name),
);

const streets = [
  { ward: "Phường B", name: "Y", total: 1 }, { ward: "Phường A", name: "Trống", total: 0 }, { ward: "Phường A", name: "X", total: 2 },
];

test("tên đường xếp theo khu vực", () => {
  const show = (area?: string) => groupStreets(streets, { area }).map((g) => [g.label, g.streets.map((s) => s.name)]);
  expect(show()).toEqual([["Phường A", ["X"]], ["Phường B", ["Y"]]]);
  expect(show("Phường A")).toEqual([["Đang có phòng", ["X"]], ["Chưa có phòng", ["Trống"]]]);
  expect(show("Phường C")).toEqual([]);
});

test("đổi khu vực chỉ bỏ trường và đường nằm ở khu vực khác", () => {
  const known = { schools: [school("b", { ward: "Phường B" })], streets };
  const chosen = { ...withSchool(NO_FILTERS, "b"), street: "Y" };
  expect(withArea(chosen, "Phường B", known)).toEqual({ ...chosen, area: "Phường B" });
  expect(withArea(chosen, undefined, known)).toEqual({ ...chosen, area: undefined });
  expect(withArea(chosen, "Phường A", known)).toEqual({ ...NO_FILTERS, area: "Phường A" });
});
