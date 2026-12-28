import { expect, test } from "vitest";
import { directionsUrl } from "@/app/map/directions";

test("link chỉ đường có đúng điểm đến", () => {
  const url = new URL(directionsUrl({ latitude: 10.7721, longitude: 106.6579 }));
  expect(url.origin + url.pathname).toBe("https://www.google.com/maps/dir/");
  expect(Object.fromEntries(url.searchParams)).toEqual({ api: "1", destination: "10.7721,106.6579" });
});
