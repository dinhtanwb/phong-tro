import { expect, test, vi } from "vitest";
import { filtersOf, getSavedFilters, MAX_SAVED_FILTERS, removeFilter, savedQueryOf, saveFilter } from "@/core/listings/saved-filters";
import type { SavedFilterStore } from "@/core/listings/ports";

const an = { id: "an" };
const fake = () => ({ add: vi.fn<SavedFilterStore["add"]>(async () => "saved"), remove: vi.fn<SavedFilterStore["remove"]>(async () => {}) });

test("đọc lại đúng bộ lọc nhiều giá trị, bỏ số trang và cách xem", () => {
  const query = "khu_vuc=Phường Diên Hồng&pn=1&pn=2&gia_den=3000000&tien_ich=wifi&tien_ich=air_con&sap_xep=moi_nhat";
  const filters = filtersOf(`${query}&xem=ban_do&trang=4`);
  expect(filters).toMatchObject({ area: "Phường Diên Hồng", bedrooms: [1, 2], maxRent: 3_000_000, amenities: ["wifi", "air_con"], sort: "moi_nhat" });
  expect(savedQueryOf(filters)).toBe(savedQueryOf(filtersOf(query)));
  expect(filtersOf(savedQueryOf(filters))).toEqual({ ...filters, view: "danh_sach" });
});

test("làm sạch dữ liệu từ trình duyệt trước khi lưu", async () => {
  const store = fake();
  expect(await saveFilter(store, an, "pn=2&la=1&__proto__=x&trang=9", "  2 PN ")).toBe("saved");
  expect(store.add).toHaveBeenCalledWith("an", { query: "pn=2", name: "2 PN" }, MAX_SAVED_FILTERS);
  for (const [query, name] of [["", "x"], ["sap_xep=moi_nhat", "x"], ["pn=2", "  "]] as const) expect(await saveFilter(store, an, query, name)).toBe("empty");
  expect(store.add).toHaveBeenCalledTimes(1);
});

test("phải đăng nhập, và chỉ xóa bộ lọc của chính mình", async () => {
  const store = fake();
  expect(await saveFilter(store, null, "pn=2", "2 PN")).toBe("sign_in");
  expect(await removeFilter(store, null, "loc")).toBe("sign_in");
  expect(store.add).not.toHaveBeenCalled();
  expect(store.remove).not.toHaveBeenCalled();
  expect(await removeFilter(store, an, "loc")).toBe("removed");
  expect(store.remove).toHaveBeenCalledWith("an", "loc");
});

test("mỗi bộ lọc kèm số phòng đang khớp", async () => {
  const rows = ["pn=1", "pn=2"].map((query) => ({ id: query, name: query, query, createdAt: new Date(0) }));
  const result = await getSavedFilters({ savedFilters: { list: async () => rows }, listings: { countPublished: async ({ bedrooms }) => bedrooms[0]! * 10 } }, "an");
  expect(result.map(({ total }) => total)).toEqual([10, 20]);
});
