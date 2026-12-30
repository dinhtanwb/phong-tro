"use client";

import { useState } from "react";

export function ShareButton({ title }: { title: string }) {
  const [message, setMessage] = useState("");

  async function share() {
    const url = window.location.origin + window.location.pathname;
    setMessage("");
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // Người dùng tự đóng bảng chia sẻ thì thôi. Lỗi khác thì chuyển sang sao chép link.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Đã sao chép link phòng.");
    } catch {
      setMessage("Không sao chép được. Bạn chép link trên thanh địa chỉ.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={share} className="h-11 rounded-lg border border-line bg-white px-4 font-semibold text-brand hover:border-brand">
        Chia sẻ phòng
      </button>
      <p role="status" className="text-sm empty:hidden">{message}</p>
    </div>
  );
}
