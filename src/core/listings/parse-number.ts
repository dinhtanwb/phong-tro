/** Đọc số tiền: "3500000", "3.500.000", "3 500 000 đ" đều được. Trả về null nếu không chắc, ví dụ "3.5". */
export function parseMoney(value: string): number | null {
  const text = value.trim().replace(/\s*(đ|vnđ|vnd)$/iu, "");
  if (!/^(\d+|\d{1,3}([.,\s]\d{3})+)$/.test(text)) return null;
  const amount = Number(text.replace(/\D/g, ""));
  return Number.isSafeInteger(amount) ? amount : null;
}
