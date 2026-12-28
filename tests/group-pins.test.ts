import { expect, test } from "vitest";
import { groupPins } from "@/app/map/group-pins";

test("gộp ghim đè lên nhau, không bỏ sót ghim nào", () => {
  const pins = [{ x: 0, y: 0 }, { x: 40, y: 10 }, { x: 200, y: 0 }, { x: 0, y: 60 }, { x: 0, y: 0 }];
  const groups = groupPins(pins);
  expect(groups.map((g) => g.length)).toEqual([3, 1, 1]);
  expect(groups.flat()).toHaveLength(pins.length);
});
