/** Bỏ dấu tiếng Việt và viết thường: "Đường Lý" thành "duong ly". */
export const stripAccents = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[đĐ]/g, "d").toLowerCase();
