import { expect, test } from "vitest";
import { moveItem } from "@/app/tin-cua-toi/dang-tin/move-item";

test("chuyển ảnh sang chỗ khác, ảnh còn lại giữ thứ tự", () => {
  const photos = ["a", "b", "c", "d"];
  expect(moveItem(photos, 2, 0)).toEqual(["c", "a", "b", "d"]);
  expect(moveItem(photos, 0, 1)).toEqual(["b", "a", "c", "d"]);
  expect(moveItem(photos, 3, 4)).toEqual(photos);
  expect(moveItem(photos, 0, -1)).toEqual(photos);
  expect(photos).toEqual(["a", "b", "c", "d"]);
});
