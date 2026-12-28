import { expect, test } from "vitest";
import { distanceKm } from "@/core/geo";

test("khoảng cách đường chim bay", () => {
  const hcm = { latitude: 10.7769, longitude: 106.7009 };
  const hanoi = { latitude: 21.0278, longitude: 105.8342 };
  expect(distanceKm(hcm, hcm)).toBe(0);
  expect(distanceKm(hcm, hanoi)).toBeGreaterThan(1130);
  expect(distanceKm(hcm, hanoi)).toBeLessThan(1150);
});
