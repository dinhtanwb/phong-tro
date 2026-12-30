"use client";

import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { addFailure, NO_FAILURES, retryDelay } from "./auto-retry";
import { EmptyState } from "./empty-state";

// Để ngoài component: mỗi lần thử lại mà vẫn lỗi thì Next.js dựng một trang lỗi mới.
let failures = NO_FAILURES;

export default function ErrorPage({ retry }: { retry: () => void }) {
  const [isWaiting, setIsWaiting] = useState(true);
  const [isRetrying, startTransition] = useTransition();
  const tryAgain = useEffectEvent(() => startTransition(() => retry()));

  useEffect(() => {
    failures = addFailure(failures, Date.now());
    const delay = retryDelay(failures);
    const timer = setTimeout(() => (delay === null ? setIsWaiting(false) : tryAgain()), delay ?? 0);
    const onOnline = () => tryAgain();
    window.addEventListener("online", onOnline);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return (
    <EmptyState isPage icon="alert" title="Chưa tải được trang này">
      <p role="status" className="text-muted">
        {isWaiting || isRetrying ? "Kết nối tới dữ liệu đang gặp lỗi. Trang sẽ tự thử lại sau vài giây." : "Đã thử lại vài lần nhưng vẫn lỗi. Bạn quay lại sau ít phút, hoặc bấm nút dưới đây."}
      </p>
      <button
        type="button" onClick={() => startTransition(() => retry())} aria-disabled={isRetrying}
        className="mt-2 h-12 cursor-pointer rounded-lg bg-brand px-5 font-semibold text-white aria-disabled:opacity-60"
      >
        {isRetrying ? "Đang thử lại…" : "Thử lại ngay"}
      </button>
    </EmptyState>
  );
}
