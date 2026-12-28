/** Đọc một ô chữ trong form. Thiếu ô hoặc gửi tệp lên thì coi như để trống. */
export const readText = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};
