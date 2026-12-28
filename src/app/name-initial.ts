/** Chữ cái đầu của tên gọi, là từ cuối trong họ tên: "Nguyễn Văn Toàn" thành "T". */
export function nameInitial(fullName: string): string {
  // NFC gộp chữ và dấu thành một ký tự, để "Ánh" ra "Á" dù bàn phím gõ dấu tách rời.
  const givenName = fullName.normalize("NFC").trim().split(/\s+/).at(-1) ?? "";
  return (Array.from(givenName)[0] ?? "").toLocaleUpperCase("vi");
}
