/**
 * Địa chỉ mạng của người gửi, hoặc null nếu không rõ. Nhận tiêu đề X-Forwarded-For.
 * Lấy địa chỉ cuối: phần này do máy chủ gần mình nhất ghi, các phần trước người gửi tự khai được.
 */
export function visitorAddress(forwardedFor: string | null): string | null {
  const address = forwardedFor?.split(",").at(-1)?.trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, "") ?? "";
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(address)) return address;
  if (!/^[0-9a-f:]+$/.test(address) || !address.includes(":")) return null;
  // Mỗi nhà mạng cấp cho một người cả dải /64 của IPv6, nên chỉ lấy bốn nhóm đầu.
  const [head = "", tail] = address.split("::");
  const groups = head ? head.split(":") : [];
  if (tail !== undefined) {
    const rest = tail ? tail.split(":") : [];
    while (groups.length + rest.length < 8) groups.push("0");
    groups.push(...rest);
  }
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":");
}
