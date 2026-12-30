import type { CurrentUser } from "@/core/accounts/ports";
import { normalizePhone, zaloUrl } from "@/core/listings/contact";
import { phoneCode, verifyPhoneNumber } from "@/server/phone-code";

/** Chủ trọ nhắn mã từ chính số của mình tới admin, nên không cần dịch vụ gửi SMS. */
export function PhoneStatus({ user: { id, phone, phoneVerified } }: { user: Pick<CurrentUser, "id" | "phone" | "phoneVerified"> }) {
  if (phoneVerified) return <p className="mt-4 text-sm">Số {phone} đã được xác thực. Đổi số thì phải xác thực lại.</p>;
  const receiver = verifyPhoneNumber();
  if (!phone || !normalizePhone(phone) || !receiver) return null;
  return (
    <div className="mt-4 rounded-lg border border-line bg-white p-4">
      <h3 className="font-medium">Xác thực số điện thoại</h3>
      <p className="mt-1 text-sm text-muted">Không bắt buộc. Xác thực rồi thì tin của bạn ghi rõ đây đúng là số của chủ trọ.</p>
      <p className="mt-2">Từ số {phone}, nhắn mã <strong className="tracking-wider">{phoneCode(id, phone)}</strong> tới số {receiver} của người quản trị, qua Zalo hoặc tin nhắn.</p>
      <a href={zaloUrl(receiver)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center font-semibold text-brand underline">Mở Zalo của người quản trị</a>
    </div>
  );
}
