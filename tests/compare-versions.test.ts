import { expect, test } from "vitest";
import { compareVersions, splitChange, type ListingContent } from "@/core/listings/compare-versions";

const before: ListingContent = {
  title: "Phòng gần trường", monthlyRent: 3_000_000, deposit: 0, houseNumber: "12", street: "Đường Lý Thường Kiệt", ward: "Phường A", legacyArea: "", roomType: "room",
  areaSqm: 20, bedrooms: 1, maxOccupants: 2, description: "Phòng thoáng.", houseRules: "",
  fees: [{ type: "electricity", unit: "per_kwh", amount: 3500 }, { type: "internet", unit: "per_month", amount: 0 }], imageKeys: ["a", "b", "c"], amenities: ["Wifi", "Gác"],
};

test("không đổi gì, kể cả chỉ khác chữ Đường, thì báo giống hệt", () => {
  expect(compareVersions(before, before).isSame).toBe(true);
  expect(compareVersions(before, { ...before, street: "Lý Thường Kiệt" }).isSame).toBe(true);
});

test("nêu đúng các ô, phí, tiện ích và ảnh đã đổi", () => {
  const changes = compareVersions(before, {
    ...before, monthlyRent: 2_000_000, houseNumber: "",
    fees: [{ type: "electricity", unit: "per_month", amount: 3500 }, { type: "water", unit: "per_m3", amount: 0 }], imageKeys: ["c", "a", "d"], amenities: ["Wifi", "Máy lạnh"],
  });
  expect(changes).toEqual({
    isSame: false, fields: ["monthlyRent", "houseNumber"],
    fees: [
      { type: "electricity", before: before.fees[0], after: { type: "electricity", unit: "per_month", amount: 3500 } },
      { type: "water", before: null, after: { type: "water", unit: "per_m3", amount: 0 } },
      { type: "internet", before: before.fees[1], after: null },
    ],
    amenities: { added: ["Máy lạnh"], removed: ["Gác"] }, images: { added: ["d"], removed: 1, isReordered: false },
  });
});

test("chỉ đổi thứ tự ảnh cũng được nêu", () => {
  const { images, isSame } = compareVersions(before, { ...before, imageKeys: ["b", "a", "c"] });
  expect([images.isReordered, isSame]).toEqual([true, false]);
});

test.each([
  ["một hai ba", "một bốn ba", { start: "một ", removed: "hai", added: "bốn", end: " ba" }],
  ["một hai", "một hai ba", { start: "một hai", removed: "", added: " ba", end: "" }],
  ["", "mới", { start: "", removed: "", added: "mới", end: "" }],
  ["lặp lặp", "lặp lặp lặp", { start: "lặp lặp", removed: "", added: " lặp", end: "" }],
])("chỉ tô phần đã sửa: %j thành %j", (a, b, parts) => {
  expect(splitChange(a, b)).toEqual(parts);
  expect(parts.start + parts.removed + parts.end).toBe(a);
  expect(parts.start + parts.added + parts.end).toBe(b);
});
