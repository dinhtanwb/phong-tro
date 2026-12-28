import { expect, test } from "vitest";
import { shortSchoolName } from "@/core/school-name";

test.each([
  ["Trường Đại học Bách khoa", "ĐH Bách khoa"],
  ["Đại học Kinh tế TP.HCM", "ĐH Kinh tế TP.HCM"],
  ["Trường Cao Đẳng Kỹ thuật Cao Thắng", "CĐ Kỹ thuật Cao Thắng"],
  ["Trường Trung học phổ thông Trường Chinh", "THPT Trường Chinh"],
  ["Trường Trung học cơ sở Lê Lợi", "THCS Lê Lợi"],
  ["Trường THPT Nguyễn Du", "THPT Nguyễn Du"],
  ["Trường Tiểu học Kim Đồng", "TH Kim Đồng"],
  ["Trường mầm non Hoa Mai", "Mầm non Hoa Mai"],
  ["Trường Mầm Non Hoa Mai", "Mầm non Hoa Mai"],
  ["Phân hiệu Trường Đại học Kiểm sát tại TP.HCM", "Phân hiệu ĐH Kiểm sát tại TP.HCM"],
  ["Trường Đại học Bách khoa".normalize("NFD"), "ĐH Bách khoa"],
])("%s", (name, expected) => expect(shortSchoolName(name)).toBe(expected));
