import { expect, test } from "vitest";
import { countByStatus, parseStatus } from "@/app/tin-cua-toi/status-filter";

test("chỉ nhận trạng thái có thật trên địa chỉ trang", () => {
  expect(parseStatus("hidden")).toBe("hidden");
  for (const value of [undefined, "", "la", ["hidden", "rented"]]) expect(parseStatus(value)).toBeUndefined();
});

test("đếm tin theo trạng thái, bỏ trạng thái không có tin", () => {
  expect(countByStatus([{ status: "rejected" }, { status: "pending" }, { status: "rejected" }])).toEqual([{ status: "pending", total: 1 }, { status: "rejected", total: 2 }]);
  expect(countByStatus([])).toEqual([]);
});
