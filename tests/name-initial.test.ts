import { expect, test } from "vitest";
import { nameInitial } from "@/app/name-initial";

test.each([
  ["Nguyễn Văn Toàn", "T"],
  ["trần thị bình", "B"],
  ["Lê Văn đức", "Đ"],
  ["Phạm Ngọc Ánh".normalize("NFD"), "Á"],
  ["  Toàn ", "T"],
  ["", ""],
])("chữ đại diện của %j là %j", (fullName, initial) => {
  expect(nameInitial(fullName)).toBe(initial);
});
