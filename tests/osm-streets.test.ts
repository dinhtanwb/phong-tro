import { expect, test } from "vitest";
import { streetName } from "@/core/listings/streets";
import streets from "@/infrastructure/areas/hcmc-streets.json";
import { createStreetDirectory } from "@/infrastructure/areas/street-directory";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { cleanStreet, distinctStreets } from "../scripts/osm-streets";

test.each([
  ["Đường Võ Thị Sáu", "Võ Thị Sáu"], ["Đường Số 5", "Đường số 5"], ["Số 5", "Đường số 5"], ["Quốc Lộ 1", "Quốc lộ 1"], ["Đường số 16 (nối dài)", "Đường số 16"],
  ["Đường 3 Tháng 2", "Đường 3 Tháng 2"], ["Đường số 3 KDC Him Lam", "Đường số 3 KDC Him Lam"], ["Đường số 5A", "Đường số 5A"],
  ["Đường 232 Cao Lỗ", null], ["Đường số 762 Hồng Bàng", null], ["Đường Chui ngầm cầu Nước Lên", null],
  ["Hẻm 12 Võ Thị Sáu", null], ["Đường Đường Hẻm 904 Đường Nguyễn Trãi", null], ["Vòng xoay Mỹ Thủy", null], ["Hầm chui Phan Thúc Duyện", null], ["Đường cao tốc Bến Lức", null], ["Cầu vượt Nguyễn Tri Phương", null],
])("làm sạch tên đường: %s", (raw, expected) => expect(cleanStreet(raw)).toBe(expected));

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
