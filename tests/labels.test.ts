import { expect, test } from "vitest";
import { formatDistance } from "@/app/labels";

test.each([[0.01, "50 m"], [0.43, "450 m"], [0.97, "950 m"], [0.98, "1 km"], [2.34, "2,3 km"]])("khoảng cách %f km", (km, text) => {
  expect(formatDistance(km)).toBe(text);
});
