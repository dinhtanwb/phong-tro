import { expect, test } from "vitest";
import { normalizePhone, toContact, zaloUrl } from "@/core/listings/contact";

test.each([
  ["0901 234 567", "0901234567"], ["+84 901.234.567", "0901234567"], ["84901234567", "0901234567"],
  ["028 3822 1234", "02838221234"], ["0000 000 001", null], ["123", null], ["", null], [null, null],
])("chuẩn hóa số %j", (input, expected) => expect(normalizePhone(input)).toBe(expected));

test("tin mẫu không bao giờ lộ số, kể cả khi số hợp lệ", () => {
  const contact = toContact({ landlordName: "A", landlordPhone: "0901234567", landlordPhoneVerified: false, isSample: true });
  expect(contact).toEqual({ status: "sample", landlordName: "A" });
});

test("tin thật không có số thì báo thiếu", () => {
  expect(toContact({ landlordName: "A", landlordPhone: null, landlordPhoneVerified: false, isSample: false }).status).toBe("missing");
});

test("link Zalo dùng số đã chuẩn hóa", () => {
  expect(zaloUrl(normalizePhone("+84 901 234 567")!)).toBe("https://zalo.me/0901234567");
});
