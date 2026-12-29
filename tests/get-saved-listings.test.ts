import { expect, test } from "vitest";
import { getSavedListings } from "@/core/listings/get-saved-listings";
import type { ListingStatus, ListingSummary } from "@/core/listings/types";

const summary = (id: string) => ({ id, title: `Phòng ${id}`, coverImageKey: "anh", createdAt: new Date(0) }) as ListingSummary;
const saved = (id: string, status: ListingStatus) => ({ id, status, title: `Phòng ${id}`, savedAt: new Date(1), monthlyRent: 3, knownRent: id === "a" ? 4 : 3, knownRented: false, note: `ghi chú ${id}` });

test("giữ thứ tự lưu, tách tin không còn hiển thị, chỉ nêu tiêu đề phòng đã cho thuê", async () => {
  const rows = [saved("c", "published"), saved("d", "rented"), saved("p", "pending"), saved("h", "hidden"), saved("a", "published")];
  const { items, gone, changes } = await getSavedListings({
    favorites: { list: async (profileId) => (profileId === "an" ? rows : []) },
    listings: { findPublishedByIds: async (ids) => ["a", "c"].filter((id) => ids.includes(id)).map(summary) },
    images: { toPublicUrl: (key) => `/x/${key}` },
  }, "an");
  expect(items.map(({ id, coverImageUrl }) => [id, coverImageUrl])).toEqual([["c", "/x/anh"], ["a", "/x/anh"]]);
  expect(items.map(({ change }) => change)).toEqual([null, { kind: "rent", before: 4 }]);
  expect(gone.map(({ id, rentedTitle, isNews }) => [id, rentedTitle, isNews])).toEqual([["d", "Phòng d", true], ["p", null, false], ["h", null, false]]);
  expect([items[1]!.note, gone[0]!.note]).toEqual(["ghi chú a", "ghi chú d"]);
  expect(changes).toBe(2);
});
