import { expect, test } from "vitest";
import { addViewed, parseViewed } from "@/app/viewed";

test("phòng vừa xem lên đầu, không lặp, tối đa 100", () => {
  expect(addViewed(["a", "b", "c"], "b")).toEqual(["b", "a", "c"]);
  const full = Array.from({ length: 100 }, (_, i) => String(i));
  expect(addViewed(full, "x")).toHaveLength(100);
});

test("dữ liệu lưu bị hỏng thì coi như chưa xem phòng nào", () => {
  expect(parseViewed(null)).toEqual([]);
  expect(parseViewed("{hỏng")).toEqual([]);
  expect(parseViewed('{"a":1}')).toEqual([]);
  expect(parseViewed('["a",1,null,"b"]')).toEqual(["a", "b"]);
});
