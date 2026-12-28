/** Bỏ dấu tiếng Việt và viết thường: "Đường Lý" thành "duong ly". */
export const stripAccents = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[đĐ]/g, "d").toLowerCase();

/** Tách thành các từ không dấu, bỏ ký tự đặc biệt: "TP. Thủ Đức" thành ["tp", "thu", "duc"]. */
export const searchWords = (text: string) => stripAccents(text).split(/[^a-z0-9]+/).filter(Boolean);
