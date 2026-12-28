import { expect, test } from "vitest";
import { streetName } from "@/core/listings/streets";
import streets from "@/infrastructure/areas/hcmc-streets.json";
import { createStreetDirectory } from "@/infrastructure/areas/street-directory";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { contains, gapBoundary, type Boundary } from "../scripts/osm";
import { cleanStreet, distinctStreets } from "../scripts/osm-streets";

test.each([
  ["Đường Võ Thị Sáu", "Võ Thị Sáu"], ["Đường Số 5", "Đường số 5"], ["Số 5", "Đường số 5"], ["Quốc Lộ 1", "Quốc lộ 1"], ["Đường số 16 (nối dài)", "Đường số 16"],
  ["Đường 3 Tháng 2", "Đường 3 Tháng 2"], ["Đường số 3 KDC Him Lam", "Đường số 3 KDC Him Lam"], ["Đường số 5A", "Đường số 5A"],
  ["Đường 232 Cao Lỗ", null], ["Đường số 762 Hồng Bàng", null], ["Đường Chui ngầm cầu Nước Lên", null],
  ["Hẻm 12 Võ Thị Sáu", null], ["Đường Đường Hẻm 904 Đường Nguyễn Trãi", null], ["Vòng xoay Mỹ Thủy", null], ["Hầm chui Phan Thúc Duyện", null], ["Đường cao tốc Bến Lức", null], ["Cầu vượt Nguyễn Tri Phương", null],
])("làm sạch tên đường: %s", (raw, expected) => expect(cleanStreet(raw)).toBe(expected));

test.each([
  ["Duong so 2", "Đường số 2"], ["Đướng Sồ 18", "Đường số 18"], ["Đương Số 57 - TML", "Đường số 57 - TML"], ["Sô 15", "Đường số 15"], ["Dường D4", "D4"], ["Dường B", null], ["Đường D", null], ["Đường D2", "D2"], ["Duong So 7 TM-TX", "Đường số 7 TM-TX"],
  ["Dương Bá Trạc", "Dương Bá Trạc"], ["Đường Dương Văn Mạnh", "Dương Văn Mạnh"],
  ["Road Number 2A", "Đường số 2A"], ["Pasteur Avenue", "Pasteur"], ["RAI _65_HCM_032", null], ["Orchard Garden access road", null],
  ["3 tháng 2", "Đường 3 Tháng 2"], ["Ba Tháng Hai", "Đường 3 Tháng 2"], ["Đường Cách Mạng Tháng 8", "Cách Mạng Tháng Tám"],
  ["Bình Hoà 18", "Bình Hòa 18"], ["Lệ Thuỷ", "Lệ Thủy"], ["Tân Kỳ Tân Quý", "Tân Kỳ Tân Quý"], ["Hoàng Diệu", "Hoàng Diệu"],
  ["Trấn Đại Nghĩa", "Trần Đại Nghĩa"], ["Nguyễn Bính", "Nguyễn Bính"],
])("sửa cách viết tên đường: %s", (raw, expected) => expect(cleanStreet(raw)).toBe(expected));

test("gộp tên chỉ khác dấu cách, gạch nối, không gộp hai số khác nhau", () => {
  expect(distinctStreets(["D 19", "D19", "D19", "ĐX-022", "ĐX 022", "ĐX 022"])).toEqual(["D19", "ĐX 022"]);
  expect(distinctStreets(["Đường số 3-1", "Đường số 31", "D2", "Đ2"])).toHaveLength(4);
});

test("suy ra ranh giới của khu vực bản đồ chưa vẽ", () => {
  const square = (name: string, x1: number, x2: number): Boundary => ({ name, segments: [[x1, 0, x2, 0], [x2, 0, x2, 1], [x2, 1, x1, 1], [x1, 1, x1, 0]] });
  // Thành phố gồm ba ô liền nhau, thiếu ranh giới ô giữa.
  const city: Boundary = { name: "TP", segments: [[0, 0, 1, 0], [1, 0, 2, 0], [2, 0, 3, 0], [3, 0, 3, 1], [3, 1, 2, 1], [2, 1, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]] };
  const gap = gapBoundary("Giữa", [city, square("Trái", 0, 1), square("Phải", 2, 3)], { south: 0, west: 0, north: 1, east: 3 });
  expect(gap.segments).toHaveLength(4);
  expect([0.5, 1.5, 2.5].map((x) => contains(gap, 0.5, x))).toEqual([false, true, false]);
});

test("cầu chỉ bị bỏ khi bản đồ ghi đó là cầu", () => {
  expect(cleanStreet("Cầu Mống", true)).toBeNull();
  expect(cleanStreet("Cầu Xéo")).toBe("Cầu Xéo");
});

test("gộp tên chỉ khác cách viết hoa", () => {
  expect(distinctStreets(["Lê lợi", "Lê Lợi", "Lê Lợi", "Đường số 10", "Đường số 2"])).toEqual(["Đường số 2", "Đường số 10", "Lê Lợi"]);
});

test("danh sách đường đã lưu: khu vực hợp lệ, tên đã chuẩn hóa", () => {
  const wards = new Set(createWardDirectory().wardNames());
  expect(Object.keys(streets).filter((ward) => !wards.has(ward))).toEqual([]);
  expect(Object.values(streets).flat().filter((name) => streetName(name) !== name)).toEqual([]);
  expect(createStreetDirectory().inWard("Phường Thủ Đức")).toContain("Võ Văn Ngân");
  expect(createStreetDirectory().inWard("constructor")).toEqual([]);
});
