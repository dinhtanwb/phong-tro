const ABBREVIATIONS: [RegExp, string][] = [
  [/đại học/giu, "ĐH"],
  [/cao đẳng/giu, "CĐ"],
  [/trung học phổ thông/giu, "THPT"],
  [/trung học cơ sở/giu, "THCS"],
  [/tiểu học/giu, "TH"],
  [/mầm non/giu, "Mầm non"],
  [/phân hiệu trường /giu, "Phân hiệu "],
];

/** Tên trường để hiển thị: "Trường Đại học Bách khoa" thành "ĐH Bách khoa". Cơ sở dữ liệu vẫn lưu tên đầy đủ. */
export function shortSchoolName(name: string): string {
  // Chỉ bỏ chữ "Trường" đứng trước loại trường, để không làm hỏng tên riêng như "THPT Trường Chinh".
  const withoutPrefix = name.normalize("NFC").trim().replace(/^trường\s+/iu, "");
  const short = ABBREVIATIONS.reduce((text, [pattern, abbreviation]) => text.replace(pattern, abbreviation), withoutPrefix);
  return short.charAt(0).toLocaleUpperCase("vi") + short.slice(1);
}
