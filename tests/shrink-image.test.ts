import { expect, test } from "vitest";
import { fitWithin } from "@/app/tin-cua-toi/dang-tin/shrink-image";

test.each([
  [4000, 3000, { width: 1600, height: 1200 }],
  [3000, 4000, { width: 1200, height: 1600 }],
  [800, 600, { width: 800, height: 600 }],
  [10000, 2, { width: 1600, height: 1 }],
])("thu ảnh %d x %d", (width, height, size) => {
  expect(fitWithin(width, height, 1600)).toEqual(size);
});
