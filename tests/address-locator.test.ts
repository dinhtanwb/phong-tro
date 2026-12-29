import { expect, test } from "vitest";
import { distanceKm, type Point } from "@/core/geo";
import { checkPlace } from "@/core/listings/set-location";
import { createAddressLocator } from "@/infrastructure/areas/address-locator";
import { createSchoolDirectory } from "@/infrastructure/areas/school-directory";
import { createStreetDirectory } from "@/infrastructure/areas/street-directory";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { streetKey } from "../scripts/osm-streets";
import { housesByStreet, middleOf, type Piece } from "../scripts/street-places";

const places = createAddressLocator();
const locate = (houseNumber: string, street = "Lý Thường Kiệt", ward = "Phường Diên Hồng") => places.locate({ ward, street, houseNumber });
const meters = (a: Point | null, b: Point | null) => distanceKm(a!, b!) * 1000;
/** Trường Đại học Bách khoa, 268 Lý Thường Kiệt. */
const university = { latitude: 10.77335, longitude: 106.65963 };

test("đặt gần đúng số nhà, chấp nhận nhiều cách ghi", () => {
  expect(meters(locate("268"), university)).toBeLessThan(400);
  for (const typed of ["Số 268", " 268 ", "268/9999"]) expect(meters(locate(typed), locate("268"))).toBeLessThan(150);
  expect(locate("268", "đường lý thường kiệt")).toEqual(locate("268"));
});

test("không có số nhà hoặc số quá xa thì lấy giữa đường", () => {
  const middle = locate("");
  expect(middle).not.toBeNull();
  for (const typed of ["99999", "Lô A5", "cuối hẻm"]) expect(locate(typed)).toEqual(middle);
});

test("cùng tên đường nhưng khác phường thì ra chỗ khác, không biết đường thì null", () => {
  expect(meters(locate("", "Tô Hiến Thành"), locate("", "Tô Hiến Thành", "Phường Hòa Hưng"))).toBeGreaterThan(200);
  expect(locate("1", "Đường không có thật")).toBeNull();
  expect(locate("1", "Lý Thường Kiệt", "constructor")).toBeNull();
});

test("mọi đường trong danh sách chọn đều có vị trí, nằm trong thành phố và gần phường", () => {
  const [streets, schools] = [createStreetDirectory(), createSchoolDirectory()];
  const all = createWardDirectory().wardNames().flatMap((ward) => streets.inWard(ward).map((street) => ({ ward, street, at: locate("", street, ward) })));
  expect(all.length).toBeGreaterThan(5000);
  expect(all.filter(({ at }) => at === null)).toEqual([]);
  // Chủ trọ bấm lưu ghim đặt sẵn thì không bao giờ bị từ chối.
  expect(all.filter(({ at, ward }) => checkPlace(at!, ward, schools, at) !== "ok")).toEqual([]);
  // Vài khu công nghiệp ở xa trường học, còn lại đều gần: dữ liệu không lẫn phường.
  expect(all.filter(({ at, ward }) => checkPlace(at!, ward, schools) !== "ok").length).toBeLessThan(all.length / 100);
});

test("điểm giữa luôn nằm trên đường, kể cả đường cong", () => {
  const at = (lat: number, lon: number) => ({ lat, lon });
  const curve: Piece[] = [[at(0, 0), at(0, 2)], [at(0, 2), at(2, 2)], [at(2, 2), at(2, 0)]];
  expect(middleOf(curve)).toEqual([1, 2]);
});

test("lọc số nhà: bỏ nhà ở xa đường hoặc ghi sai, sửa lỗi gõ tên đường", () => {
  const line: Piece[] = [[{ lat: 10.77, lon: 106.66 }, { lat: 10.77, lon: 106.67 }]];
  const streets = new Map(["Trần Hưng Đạo", "Tăng Nhơn Phú"].map((name) => [streetKey(name), line]));
  const house = (number: string, street: string, lat = 10.7701) => ({ number, street, lat, lon: 106.665 });
  const found = housesByStreet([
    house("12a", "Đường Trần Hưng Ðạo"), house("12A", "Trần Hưng Đạo"), house("5", "Dương Tăng Nhơn Phú"), house("7", "Trần Hưng Đạo", 10.772), house("7/3", "Trần Hưng Đạo", 10.772),
    house("Lô B", "Trần Hưng Đạo"), house("9", "Đường khác"),
  ], streets);
  expect(found.get(streetKey("Trần Hưng Đạo"))).toEqual([["7/3", 10.772, 106.665], ["12A", 10.7701, 106.665]]);
  expect(found.get(streetKey("Tăng Nhơn Phú"))).toEqual([["5", 10.7701, 106.665]]);
});
