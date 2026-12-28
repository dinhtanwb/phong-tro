import { expect, test } from "vitest";
import { SCHOOL_TYPES } from "@/core/listings/types";
import { createSchoolDirectory } from "@/infrastructure/areas/school-directory";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { contains, toBoundary } from "../scripts/osm";
import { schoolTypeOf, splitCampus, withoutDuplicates } from "../scripts/osm-schools";
import { school } from "./fake-schools";

test.each([
  ["Trường Đại học Luật TP.HCM", "dai_hoc"], ["Học viện Hàng không Việt Nam", "dai_hoc"], ["Phân hiệu Trường Đại học Thủy Lợi", "dai_hoc"],
  ["Trường Cao Đẳng Kỹ thuật Cao Thắng", "cao_dang"], ["Trường Tiểu học, THCS và THPT Việt Mỹ", "thpt"],
  ["Trường Tiểu học - Trung học cơ sở Khai Nguyên", "thcs"], ["Trường Tiểu học Kim Đồng", "tieu_hoc"], ["Trường mầm non Hoa Mai", "mam_non"],
  ["Trung tâm Ngoại ngữ Dương Minh", null], ["Trường Trung cấp Phương Nam", null], ["Học viện Quốc Tế Mỹ", null], ["tập lái xe", null],
])("loại trường: %s", (name, type) => expect(schoolTypeOf(name)).toBe(type));

test("tách tên cơ sở", () => {
  expect(splitCampus("Trường Đại học Luật Thành phố Hồ Chí Minh (cơ sở 2)")).toEqual({ name: "Trường Đại học Luật TP.HCM", campus: "Cơ sở 2" });
  expect(splitCampus("Trường Đại học Hoa Sen - Cơ sở Thành Thái")).toEqual({ name: "Trường Đại học Hoa Sen", campus: "Cơ sở Thành Thái" });
  expect(splitCampus("Trường Trung học cơ sở Lê Lợi")).toEqual({ name: "Trường Trung học cơ sở Lê Lợi", campus: null });
});

test("điểm nằm trong ranh giới, các đoạn không cần theo thứ tự", () => {
  const p = (lat: number, lon: number) => ({ lat, lon });
  const square = toBoundary({ type: "relation", id: 1, members: [
    { type: "way", role: "outer", geometry: [p(0, 0), p(0, 2), p(2, 2)] }, { type: "way", role: "outer", geometry: [p(0, 0), p(2, 0), p(2, 2)] },
  ] });
  expect(contains(square, 1, 1)).toBe(true);
  expect(contains(square, 1, 3)).toBe(false);
});

test("bỏ trường trùng, giữ các cơ sở khác nhau", () => {
  const kept = withoutDuplicates([
    school("1", { name: "ĐH Luật" }), school("2", { name: "Trường Đại học Luật", campus: "Nguyễn Tất Thành" }),
    school("3", { name: "Trường Đại học Luật", campus: "Cơ sở 2", ward: "Phường B", latitude: 10.9 }),
  ]);
  expect(kept.map((s) => s.code)).toEqual(["2", "3"]);
});

test("danh sách trường đã lưu: đủ các cấp, khu vực hợp lệ, mã không trùng và dùng được trên URL", () => {
  const schools = createSchoolDirectory().all();
  const wards = new Set(createWardDirectory().wardNames());
  expect(new Set(schools.map((s) => s.type))).toEqual(new Set(SCHOOL_TYPES));
  expect(schools.filter((s) => !wards.has(s.ward) || !/^[a-z0-9_]{1,40}$/.test(s.code))).toEqual([]);
  expect(new Set(schools.map((s) => s.code)).size).toBe(schools.length);
  expect(createSchoolDirectory().find("hcmut")?.ward).toBe("Phường Diên Hồng");
});
