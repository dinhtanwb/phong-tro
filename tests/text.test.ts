import { expect, test } from "vitest";
import { searchWords, stripAccents } from "@/core/text";

test.each([
  ["Đường Lý Thường Kiệt", "duong ly thuong kiet"],
  ["ĐẶNG Ngữ Ỷ", "dang ngu y"],
  ["Lý".normalize("NFD"), "ly"],
  ["Quận 10", "quan 10"],
])("bỏ dấu %s", (input, expected) => expect(stripAccents(input)).toBe(expected));

test("tách từ, bỏ ký tự đặc biệt", () => {
  expect(searchWords("Phòng trọ, TP. Thủ Đức")).toEqual(["phong", "tro", "tp", "thu", "duc"]);
  expect(searchWords("%_ ")).toEqual([]);
});
