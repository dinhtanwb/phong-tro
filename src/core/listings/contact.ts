/** Thông tin liên hệ được phép hiện ra ngoài. */
export type ListingContact =
  | { status: "available"; landlordName: string; phone: string; isPhoneVerified?: boolean }
  | { status: "sample"; landlordName: string }
  | { status: "missing"; landlordName: string };

/** Đưa về dạng 0xxxxxxxxx. Trả về null nếu không phải số điện thoại Việt Nam. */
export function normalizePhone(value: string | null): string | null {
  const digits = (value ?? "").replace(/[\s.()-]/g, "").replace(/^(\+84|84)(?=\d{9,10}$)/, "0");
  return /^0[1-9]\d{8,9}$/.test(digits) ? digits : null;
}

/** Tin mẫu không bao giờ trả về số, để không ai gọi nhầm người thật. */
export function toContact(source: { landlordName: string; landlordPhone: string | null; landlordPhoneVerified: boolean; isSample: boolean }): ListingContact {
  const { landlordName } = source;
  if (source.isSample) return { status: "sample", landlordName };
  const phone = normalizePhone(source.landlordPhone);
  return phone ? { status: "available", landlordName, phone, isPhoneVerified: source.landlordPhoneVerified } : { status: "missing", landlordName };
}

/** Nhận số đã chuẩn hóa dạng 0xxxxxxxxx. */
export const zaloUrl = (phone: string) => `https://zalo.me/${phone}`;
