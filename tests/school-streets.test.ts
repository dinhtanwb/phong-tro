import { expect, test } from "vitest";
import { createSchoolDirectory } from "@/infrastructure/areas/school-directory";
import { createStreetDirectory } from "@/infrastructure/areas/street-directory";
import { metersToLine, outlineOf } from "../scripts/osm";
import { createStreetFinder } from "../scripts/school-streets";

const p = (lat: number, lon: number) => ({ lat, lon });

test("khoảng cách tới đường gấp khúc", () => {
  expect(metersToLine(p(0, 0), [p(0.001, -1), p(0.001, 1)])).toBeCloseTo(111.32, 1);
  expect(metersToLine(p(0, 0), [p(0, 0.001), p(0, 0.002)])).toBeCloseTo(111.32, 1);
});

test("lấy mọi đường sát khuôn viên, không có thì lấy một đường gần nhất", () => {
  const find = createStreetFinder([
    { name: "Bắc", line: [p(0.0021, -0.01), p(0.0021, 0.01)] }, { name: "Đông", line: [p(-0.01, 0.0022), p(0.01, 0.0022)] },
    { name: "Xa", line: [p(0.0035, -0.01), p(0.0035, 0.01)] },
  ]);
  const campus = outlineOf({ type: "way", id: 1, geometry: [p(0, 0), p(0, 0.002), p(0.002, 0.002), p(0.002, 0), p(0, 0)] });
  expect(find(campus)).toEqual(["Bắc", "Đông"]);
  expect(find([p(0.0045, 0.006)])).toEqual(["Xa"]);
  expect(find([p(0.5, 0.5)])).toEqual([]);
});

test("dữ liệu đã lưu: đường của trường luôn có trong bộ lọc của khu vực, và hầu hết trường có tên đường", () => {
  const streets = createStreetDirectory();
  const schools = createSchoolDirectory().all();
  expect(schools.filter((s) => s.streets.some((name) => !streets.inWard(s.ward).includes(name)))).toEqual([]);
  expect(schools.filter((s) => s.streets.length > 0).length / schools.length).toBeGreaterThan(0.85);
  expect(createSchoolDirectory().find("hcmut")?.streets).toEqual(expect.arrayContaining(["Lý Thường Kiệt", "Tô Hiến Thành"]));
});
