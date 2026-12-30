import { expect, test, vi } from "vitest";
import type { RateLimiter } from "@/core/accounts/ports";
import { REQUEST_RULES, takeRequest } from "@/core/accounts/request-limit";
import { visitorAddress } from "@/core/accounts/visitor";

test.each([
  ["1.2.3.4", "1.2.3.4"],
  ["9.9.9.9, 1.2.3.4", "1.2.3.4"],
  ["::ffff:1.2.3.4", "1.2.3.4"],
  ["2001:DB8:1:2:aaaa:bbbb:cccc:dddd", "2001:db8:1:2"],
  ["2001:db8:0001:2::9", "2001:db8:1:2"],
  ["2001:db8::1", "2001:db8:0:0"],
  ["::1", "0:0:0:0"],
  ["unknown", null],
  ["", null],
  [null, null],
])("địa chỉ của %s là %s", (header, address) => expect(visitorAddress(header)).toBe(address));

test("mỗi người, mỗi việc, mỗi khoảng thời gian đếm riêng", async () => {
  const counts = new Map<string, number>();
  const take = vi.fn<RateLimiter["take"]>(async (key, { max }) => {
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts.get(key)! > max ? new Date() : null;
  });
  const start = 60 * 60_000 * 1000;
  const { max } = REQUEST_RULES["dang-ky"];
  for (let i = 0; i < max; i++) expect(await takeRequest({ take }, "dang-ky", "a", start)).toBe(0);
  expect(await takeRequest({ take }, "dang-ky", "a", start + 45 * 60_000)).toBe(15);
  expect(await takeRequest({ take }, "dang-ky", "b", start)).toBe(0);
  expect(await takeRequest({ take }, "dang-nhap", "a", start)).toBe(0);
  expect(await takeRequest({ take }, "dang-ky", "a", start + 60 * 60_000)).toBe(0);
  take.mockClear();
  expect(await takeRequest({ take }, "dang-ky", null)).toBe(0);
  expect(take).not.toHaveBeenCalled();
});
