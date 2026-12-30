import { Icon } from "../../icons";

const TIPS = [
  "Xem phòng tận nơi trước khi đưa tiền. Đừng chuyển khoản giữ chỗ khi mới chỉ xem ảnh.",
  "Hỏi giấy tờ nhà và giấy tờ tùy thân của người nhận tiền. Người cho thuê lại thì cần có hợp đồng thuê cho phép cho thuê lại.",
  "Ghi giấy nhận cọc có chữ ký hai bên: số tiền, ngày dọn vào, khi nào được trả lại, khi nào mất cọc.",
  "Chuyển khoản đúng tên người ký giấy, ghi rõ nội dung là tiền cọc phòng, và giữ lại biên lai.",
  "Cảnh giác khi giá rẻ hơn hẳn các phòng quanh đó, hoặc bị giục cọc ngay kẻo mất phòng.",
];

/** Hiện sẵn điều quan trọng nhất, bấm vào để đọc đủ. Dùng <details> để đọc được cả khi JavaScript chưa chạy. */
export function DepositTips() {
  return (
    <aside aria-label="Lưu ý khi đặt cọc" className="mt-5 max-w-prose rounded-xl bg-sand px-4 pt-4">
      <p className="flex gap-2 font-semibold"><Icon name="shield" className="size-6 text-[#8a5a12]" />Chưa xem phòng thì đừng chuyển tiền cọc</p>
      <details>
        <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Cách tránh bị lừa tiền cọc</summary>
        <ul className="grid list-disc gap-2 pb-4 pl-5 marker:text-brand">{TIPS.map((tip) => <li key={tip}>{tip}</li>)}</ul>
      </details>
    </aside>
  );
}
