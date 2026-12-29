import { expect, test } from "vitest";
import { groupReports } from "@/core/listings/group-reports";
import type { ReceivedReport } from "@/core/listings/reports";

const report = (id: string, listingId: string | null, reason: ReceivedReport["reason"] = "scam", listingTitle = `Tin ${listingId}`): ReceivedReport => ({
  id, listingId, listingTitle, reason, listingStatus: listingId === null ? null : "published", landlordName: listingId === null ? null : "An", reporterName: "Bình", details: "", status: "open", createdAt: new Date(0), note: "", handlerName: null, handledAt: null,
});

test("gom theo tin, tin bị báo cáo nhiều nhất trước, còn lại giữ thứ tự", () => {
  const groups = groupReports([report("1", "a"), report("2", "b"), report("3", "c"), report("4", "c")]);
  expect(groups.map(({ key, reports }) => [key, reports.map(({ id }) => id)])).toEqual([["c", ["3", "4"]], ["a", ["1"]], ["b", ["2"]]]);
});

test("đếm từng lý do, lý do nhiều người chọn nhất trước", () => {
  const [group] = groupReports([report("1", "a", "wrong_price"), report("2", "a", "scam"), report("3", "a", "scam")]);
  expect(group!.reasons).toEqual([{ reason: "scam", total: 2 }, { reason: "wrong_price", total: 1 }]);
});

test("tin đổi tiêu đề vẫn là một nhóm, các tin đã xóa thì để riêng", () => {
  const groups = groupReports([report("1", "a", "scam", "Cũ"), report("2", "a", "scam", "Mới"), report("3", null), report("4", null)]);
  expect(groups.map(({ key, listingTitle }) => [key, listingTitle])).toEqual([["a", "Mới"], ["3", "Tin null"], ["4", "Tin null"]]);
  expect(groupReports([])).toEqual([]);
});
