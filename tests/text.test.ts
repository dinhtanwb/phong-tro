import { expect, test } from "vitest";
import { stripAccents } from "../scripts/text";

test.each([
  ["Đường Lý Thường Kiệt", "duong ly thuong kiet"],
  ["ĐẶNG Ngữ Ỷ", "dang ngu y"],
  ["Lý".normalize("NFD"), "ly"],
  ["Quận 10", "quan 10"],
])("bỏ dấu %s", (input, expected) => expect(stripAccents(input)).toBe(expected));
