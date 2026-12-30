import type { RentCheck } from "@/core/listings/check-rent";
import { formatVnd } from "../../labels";

/** Chỉ để admin chú ý, không chặn duyệt: giá lạ vẫn có thể đúng. */
export function RentNote({ check, rent, ward }: { check: RentCheck | null; rent: number; ward: string }) {
  if (!check) return <p className="mb-6 text-sm text-muted">Chưa đủ tin tương tự để so giá thuê.</p>;
  const { verdict, scope, total, samples, median } = check;
  const basis = `Giá ở giữa của ${total} phòng cùng loại, diện tích gần bằng ở ${scope === "ward" ? ward : "TP.HCM"} là ${formatVnd(median)}/tháng${samples > 0 ? `, trong đó có ${samples} phòng minh họa` : ""}.`;
  if (verdict === "normal") return <p className="mb-6 text-sm text-muted">Giá thuê không có gì lạ. {basis}</p>;
  return (
    <div className="mb-6 rounded-2xl border border-red-700 bg-white p-5">
      <p className="font-semibold text-red-700">Giá thuê {verdict === "low" ? "thấp" : "cao"} bất thường: {formatVnd(rent)}/tháng</p>
      <p className="mt-1">{basis}</p>
      <p className="mt-1">{verdict === "low" ? "Có thể ghi thiếu số 0, hoặc là tin giả để dụ đặt cọc." : "Có thể ghi thừa số 0."} Bạn kiểm tra kỹ trước khi duyệt.</p>
    </div>
  );
}
