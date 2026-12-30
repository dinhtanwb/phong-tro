"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveListingAction, unsaveListingAction } from "./save-actions";
import { hasNote, markSaved, useIsSaved } from "./saved";
import { UNSAVE_WARNING } from "./unsave-warning";
import { LockableButton } from "./lockable-button";

/** `compact`: chỉ có hình trái tim, đặt trên ảnh của thẻ phòng. */
export function SaveButton({ id, title, compact = false }: { id: string; title: string; compact?: boolean }) {
  const isSaved = useIsSaved(id);
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function toggle() {
    if (isSaved && hasNote(id) && !window.confirm(UNSAVE_WARNING)) return;
    setError("");
    startTransition(async () => {
      const result = await (isSaved ? unsaveListingAction : saveListingAction)(id).catch(() => ({ error: "Chưa thực hiện được. Bạn kiểm tra mạng rồi thử lại." }));
      if (result === "done") markSaved(id, !isSaved);
      else if (result === "sign_in") router.push(`/dang-nhap?tiep=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      else setError(result.error);
    });
  }

  const button = (
    <LockableButton
      type="button" onClick={toggle} isLocked={isPending}
      // Nút có chữ thì chữ đã nói rõ tin được lưu hay chưa. Đặt thêm nhãn khác chữ là điều khiển bằng giọng nói không bấm được.
      aria-pressed={compact ? isSaved : undefined} aria-label={compact ? `Lưu tin ${title}` : undefined}
      className={compact
        ? "grid size-12 cursor-pointer place-items-center rounded-full transition-transform hover:scale-110 focus-visible:-outline-offset-4 aria-disabled:opacity-60"
        : "inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-4 font-semibold text-ink hover:border-ink aria-disabled:opacity-60"}
    >
      <Heart isFilled={isSaved} onPhoto={compact} />
      {!compact && (isSaved ? "Đã lưu, bấm để bỏ" : "Lưu tin")}
    </LockableButton>
  );
  // Thẻ phòng có lớp liên kết phủ kín, nên nút phải nằm trên lớp đó.
  if (compact) {
    return (
      <div className="absolute top-1 right-1 z-10 grid max-w-[70%] justify-items-end gap-1">
        {button}
        <p role="alert" className="rounded-md bg-white px-2 py-1 text-sm font-medium text-red-700 shadow empty:hidden">{error}</p>
      </div>
    );
  }
  return (
    <div>
      {button}
      <p role="alert" className="mt-1 text-sm font-medium text-red-700 empty:hidden">{error}</p>
    </div>
  );
}

/** Trên ảnh thì tim viền trắng, ruột tối: ảnh sáng hay tối đều thấy rõ. */
function Heart({ isFilled, onPhoto }: { isFilled: boolean; onPhoto: boolean }) {
  const color = onPhoto ? `stroke-white ${isFilled ? "fill-red-600" : "fill-black/50"}` : isFilled ? "fill-red-600 stroke-red-600" : "fill-none stroke-ink";
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`stroke-2 ${onPhoto ? "size-7" : "size-6"} ${color}`}>
      <path strokeLinejoin="round" d="M12 20.5 4.2 12.8a5 5 0 0 1 7.1-7.1l.7.8.7-.8a5 5 0 0 1 7.1 7.1Z" />
    </svg>
  );
}
