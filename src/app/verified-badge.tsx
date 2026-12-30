/** Nhãn cho tin đã được người quản trị kiểm tra tận nơi. */
export const VerifiedBadge = ({ onPhoto = false }: { onPhoto?: boolean }) => (
  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${onPhoto ? "bg-white shadow-sm" : "bg-tint text-brand"}`}>
    <svg aria-hidden viewBox="0 0 16 16" className="size-4 fill-none stroke-brand stroke-2"><path strokeLinecap="round" strokeLinejoin="round" d="m3 8.5 3.2 3.2L13 5" /></svg>
    Đã xác minh
  </span>
);
