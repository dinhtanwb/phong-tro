"use client";

import type { DraftErrors } from "@/core/listings/draft-errors";
import { sectionStates, targetOf } from "./form-sections";

/** Đưa con trỏ và màn hình tới một chỗ trong form. Không dùng link #, để nút Quay lại không phải đi qua từng phần. */
function jumpTo(id: string, block: ScrollLogicalPosition) {
  const target = document.getElementById(id);
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block });
}

/** Thanh dính đầu trang: phần nào đã đủ, bấm để tới phần đó. */
export function FormProgress({ errors, isChecked }: { errors: DraftErrors; isChecked: boolean }) {
  return (
    <nav aria-label="Các phần bắt buộc của tin" className="top-bar sticky top-0 z-10 -mx-4 border-b border-line bg-white px-4">
      <ul className="grid grid-cols-5 gap-1.5">
        {sectionStates(errors).map(({ id, label, wrong }) => {
          const isDone = wrong.length === 0;
          const [bar, text] = isDone ? ["bg-brand", "text-brand"] : isChecked ? ["bg-red-700", "text-red-700"] : ["bg-line", "text-muted"];
          return (
            <li key={id}>
              <button type="button" onClick={() => jumpTo(id, "start")} className={`flex min-h-12 w-full cursor-pointer flex-col justify-center gap-1.5 text-sm font-medium ${text}`}>
                <span aria-hidden className={`h-1 w-full rounded-full ${bar}`} />
                <span className="whitespace-nowrap">{isDone && <span aria-hidden>✓ </span>}{label}<span className="sr-only">{isDone ? ", đã đủ" : `, còn ${wrong.length} chỗ`}</span></span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Hiện sau khi bấm kiểm tra mà còn nhiều chỗ sai. Sửa xong chỗ nào thì chỗ đó tự biến mất. */
export function ErrorSummary({ errors, ref }: { errors: DraftErrors; ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} tabIndex={-1} role="group" aria-labelledby="loi-tieu-de" className="rounded-2xl border border-red-700 bg-white pt-4">
      <h2 id="loi-tieu-de" className="px-4 font-bold text-red-700">Còn {Object.keys(errors).length} chỗ cần sửa</h2>
      <p className="px-4 text-sm text-muted">Bấm vào từng phần để tới chỗ cần sửa.</p>
      <ul className="mt-2 divide-y divide-line border-t border-line">
        {sectionStates(errors).map(({ id, label, wrong: [first], names }) => first && (
          <li key={id}>
            <button type="button" onClick={() => jumpTo(targetOf(first), "center")} className="min-h-12 w-full cursor-pointer px-4 py-2 text-left hover:text-brand">
              <span className="font-semibold">{label}:</span> {names.join(", ")}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
