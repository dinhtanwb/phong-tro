import { expect, test } from "vitest";
import { parseMoney } from "@/core/listings/parse-number";

test.each([
  ["3500000", 3_500_000], ["3.500.000", 3_500_000], ["3,500,000", 3_500_000], [" 3 500 000 đ ", 3_500_000], ["0", 0],
  ["3.5", null], ["3,5 triệu", null], ["-5000", null], ["35.00.000", null], ["", null], ["9".repeat(30), null],
])("đọc số tiền %j", (text, amount) => {
  expect(parseMoney(text)).toBe(amount);
});
