import { describe, expect, test, vi } from "vitest";
import { addFailure, NO_FAILURES, retryDelay } from "@/app/auto-retry";
import { retryReads } from "@/infrastructure/postgres/retry-reads";

const lost = (code = "CONNECTION_CLOSED") => new Error("Failed query", { cause: Object.assign(new Error("mất kết nối"), { code }) });

describe("máy chủ đọc lại khi mất kết nối", () => {
  test("đứt kết nối một lần thì người dùng không thấy lỗi", async () => {
    const count = vi.fn().mockRejectedValueOnce(lost()).mockResolvedValue(7);
    expect(await retryReads({ count }, 0).count("a", 1)).toBe(7);
    expect(count.mock.calls).toEqual([["a", 1], ["a", 1]]);
  });

  test("vẫn đứt thì báo lỗi, chỉ thử lại một lần", async () => {
    const count = vi.fn().mockRejectedValue(lost("57P01"));
    await expect(retryReads({ count }, 0).count()).rejects.toThrow("Failed query");
    expect(count).toHaveBeenCalledTimes(2);
  });

  test("lỗi khác, ví dụ câu lệnh sai, thì không thử lại", async () => {
    const count = vi.fn().mockRejectedValue(lost("42601"));
    await expect(retryReads({ count }, 0).count()).rejects.toThrow();
    expect(count).toHaveBeenCalledTimes(1);
  });
});

test("trang lỗi tự thử lại ba lần, mỗi lần chờ lâu hơn, rồi thôi", () => {
  let failures = NO_FAILURES;
  const delays = Array.from({ length: 4 }, (_, i) => retryDelay((failures = addFailure(failures, 1_000_000 + i * 20_000))));
  expect(delays).toEqual([2_000, 5_000, 15_000, null]);
  expect(retryDelay(addFailure(failures, failures.at + 60_001))).toBe(2_000);
});
