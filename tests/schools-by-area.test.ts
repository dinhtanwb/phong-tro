import { expect, test } from "vitest";
import { groupSchools } from "@/core/listings/schools-by-area";
import { school } from "./fake-schools";

const schools = [
  school("b", { ward: "Phường B" }), school("a1"), school("a2", { type: "cao_dang" }), school("a3", { type: "mam_non" }), school("b2", { ward: "Phường B", type: "thpt" }),
];
const show = (choice: { area?: string; school?: string }) => groupSchools(schools, choice).map((g) => [g.ward, g.type, g.schools.map((s) => s.code)]);

test("chưa chọn khu vực: đại học, cao đẳng xếp theo khu vực, cộng trường đang chọn", () => {
  expect(show({})).toEqual([["Phường A", null, ["a1", "a2"]], ["Phường B", null, ["b"]]]);
  expect(show({ school: "b2" })).toEqual([["Phường A", null, ["a1", "a2"]], ["Phường B", null, ["b", "b2"]]]);
});

test("đã chọn khu vực: mọi cấp học của khu vực đó", () => {
  expect(show({ area: "Phường A" })).toEqual([["Phường A", "dai_hoc", ["a1"]], ["Phường A", "cao_dang", ["a2"]], ["Phường A", "mam_non", ["a3"]]]);
  expect(show({ area: "Phường C" })).toEqual([]);
  expect(show({ area: "Phường A", school: "b" }).at(-1)).toEqual(["Phường B", "dai_hoc", ["b"]]);
});
