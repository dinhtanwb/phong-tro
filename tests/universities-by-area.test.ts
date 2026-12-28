import { expect, test } from "vitest";
import { NO_FILTERS, withUniversity } from "@/core/listings/listing-filters";
import { universitiesByArea, withArea } from "@/core/listings/universities-by-area";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import universityWards from "@/infrastructure/areas/university-wards.json";

const schools = [
  { code: "x", name: "X", ward: null }, { code: "b", name: "B", ward: "Phường B" },
  { code: "a1", name: "A1", ward: "Phường A" }, { code: "a2", name: "A2", ward: "Phường A" },
];
const show = (filters: { area?: string; university?: string }) =>
  universitiesByArea(schools, filters).map((g) => [g.ward, g.universities.map((u) => u.code)]);

test("trường xếp theo khu vực", () => {
  expect(show({})).toEqual([["Phường A", ["a1", "a2"]], ["Phường B", ["b"]], [null, ["x"]]]);
  expect(show({ area: "Phường A" })).toEqual([["Phường A", ["a1", "a2"]]]);
  expect(show({ area: "Phường C" })).toEqual([]);
  expect(show({ area: "Phường A", university: "b" })).toEqual([["Phường A", ["a1", "a2"]], ["Phường B", ["b"]]]);
});

test("đổi khu vực chỉ bỏ trường khi trường nằm ở khu vực khác", () => {
  const chosen = withUniversity(NO_FILTERS, "b");
  expect(withArea(chosen, "Phường B", schools)).toEqual({ ...chosen, area: "Phường B" });
  expect(withArea(chosen, undefined, schools)).toEqual({ ...chosen, area: undefined });
  expect(withArea(chosen, "Phường A", schools)).toEqual({ ...NO_FILTERS, area: "Phường A" });
});

test("khu vực của mọi trường có trong danh mục phường, xã", () => {
  const wards = createWardDirectory();
  for (const [code, ward] of Object.entries(universityWards)) {
    expect(wards.wardOfUniversity(code)).toBe(ward);
    expect(wards.wardNames()).toContain(ward);
  }
  expect(wards.wardOfUniversity("constructor")).toBeNull();
});
