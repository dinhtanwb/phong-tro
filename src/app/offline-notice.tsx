"use client";

import { useEffect, useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** Báo khi đang xem mà mất mạng, và bật sw.js để mở trang khác lúc mất mạng vẫn có lời giải thích. */
export function OfflineNotice() {
  const isOnline = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

  useEffect(() => {
    // Lúc phát triển không bật, để khỏi lẫn với việc nạp lại code.
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Không bật được, ví dụ duyệt web ẩn danh, thì web vẫn chạy như thường.
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  return (
    <p role="status" className="sticky top-0 z-[1200] bg-[#b3400e] px-4 py-2 text-center font-medium text-white empty:hidden">
      {!isOnline && "Đang mất mạng. Nội dung bạn đang xem có thể đã cũ."}
    </p>
  );
}
