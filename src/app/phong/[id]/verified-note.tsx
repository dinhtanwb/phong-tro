import { VerifiedBadge } from "../../verified-badge";

const VERIFIED = "Người quản trị đã kiểm tra phòng có thật tại địa chỉ này. Giá và tình trạng phòng vẫn có thể thay đổi, nên bạn hãy xem phòng trước khi đặt cọc.";
const NOT_VERIFIED = "Nội dung tin đã được duyệt, nhưng chưa ai kiểm tra phòng có thật hay không. Bạn hãy xem phòng trước khi đặt cọc.";
const SAMPLE = "Đây là phòng minh họa, nhãn chỉ để xem thử. Với phòng thật, nhãn này nghĩa là người quản trị đã kiểm tra phòng có thật tại địa chỉ ghi trong tin.";

/** Tình trạng xác minh, bấm vào để đọc ý nghĩa. Dùng <details> để đọc được cả khi JavaScript chưa chạy. */
export function VerifiedNote({ isVerified, isSample }: { isVerified: boolean; isSample: boolean }) {
  // Phòng minh họa chưa có nhãn thì không có gì để giải thích.
  if (isSample && !isVerified) return null;
  return (
    <details className="mt-2 max-w-prose">
      <summary className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-2">
        {isVerified ? <VerifiedBadge /> : <span className="font-semibold text-muted">Chưa xác minh</span>}
        <span className="text-sm text-muted underline">Nghĩa là gì?</span>
      </summary>
      <p className="rounded-lg border border-line bg-white p-4">{isSample ? SAMPLE : isVerified ? VERIFIED : NOT_VERIFIED}</p>
    </details>
  );
}
