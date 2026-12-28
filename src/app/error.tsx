"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-2xl font-bold">Chưa tải được danh sách phòng</h1>
      <p className="mt-2 text-muted">Kết nối tới dữ liệu đang gặp lỗi. Bạn thử lại sau ít phút.</p>
      <button onClick={reset} className="mt-6 rounded-lg bg-brand px-4 py-2 font-semibold text-white">Thử lại</button>
    </main>
  );
}
