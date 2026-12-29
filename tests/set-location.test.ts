import { expect, test, vi } from "vitest";
import type { AddressLocator, OwnListingStore } from "@/core/listings/ports";
import { checkPlace, setLocation } from "@/core/listings/set-location";
import type { ListingDetail, ListingStatus } from "@/core/listings/types";
import { createSchoolDirectory } from "@/infrastructure/areas/school-directory";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";

const schools = createSchoolDirectory();
const landlord = { id: "an", role: "landlord" as const };
const ward = "Phường Diên Hồng";
const near = { latitude: 10.77221234, longitude: 106.65771234 };
const setup = ({ status = "published" as ListingStatus, owned = true, saved = true } = {}) => ({
  schools,
  places: { locate: vi.fn<AddressLocator["locate"]>(() => null) },
  own: {
    find: vi.fn<OwnListingStore["find"]>(async () => (owned ? { status, rejectionReason: null, blockedReason: null, detail: { ward } as ListingDetail } : null)),
    setLocation: vi.fn<OwnListingStore["setLocation"]>(async () => saved),
  },
});

test.each(["published", "hidden"] as const)("chủ trọ ghim được tin %s", async (status) => {
  const deps = setup({ status });
  expect(await setLocation(deps, landlord, "tin", near)).toBe("saved");
  expect(deps.own.setLocation).toHaveBeenCalledWith("an", "tin", { latitude: 10.772212, longitude: 106.657712 });
});

test("không ghim được tin của người khác hoặc tin chưa được duyệt", async () => {
  for (const deps of [setup({ owned: false }), setup({ status: "pending" }), setup({ status: "rejected" }), setup({ status: "rented" })]) {
    expect(await setLocation(deps, landlord, "tin", near)).toBe("not_found");
    expect(deps.own.setLocation).not.toHaveBeenCalled();
  }
  expect(await setLocation(setup({ saved: false }), landlord, "tin", near)).toBe("not_found");
});

test("khách và người thuê không ghim được", async () => {
  const deps = setup();
  expect(await setLocation(deps, null, "tin", near)).toBe("sign_in");
  expect(await setLocation(deps, { id: "x", role: "renter" }, "tin", near)).toBe("wrong_role");
  expect(deps.own.find).not.toHaveBeenCalled();
});

test("từ chối vị trí ngoài thành phố, xa phường đã khai hoặc không phải số", async () => {
  const deps = setup();
  expect(await setLocation(deps, landlord, "tin", { latitude: 21.03, longitude: 105.85 })).toBe("outside_city");
  expect(await setLocation(deps, landlord, "tin", { latitude: Number.NaN, longitude: 106.6 })).toBe("outside_city");
  // Làng đại học Thủ Đức, cách Phường Diên Hồng hơn 15 km.
  expect(await setLocation(deps, landlord, "tin", { latitude: 10.8751, longitude: 106.8007 })).toBe("far_from_ward");
  expect(deps.own.setLocation).not.toHaveBeenCalled();
});

test("đường xa mọi trường trong phường vẫn ghim được quanh chỗ mà địa chỉ chỉ tới", async () => {
  const deps = setup();
  const remote = { latitude: 10.8751, longitude: 106.8007 };
  deps.places.locate.mockReturnValue(remote);
  expect(await setLocation(deps, landlord, "tin", { ...remote, latitude: 10.88 })).toBe("saved");
  expect(await setLocation(deps, landlord, "tin", { latitude: 11.3, longitude: 106.8 })).toBe("far_from_ward");
});

test("mọi trường đều nằm trong phường của mình, phường không có trường chỉ xét khung thành phố", () => {
  expect(schools.all().filter((school) => checkPlace(school, school.ward, schools) !== "ok")).toEqual([]);
  expect(createWardDirectory().wardNames()).toContain(ward);
  expect(checkPlace(near, "Phường không có trường", schools)).toBe("ok");
});
