import type { Metadata } from "next";
import Link from "next/link";
import { NAV_LINKS } from "./site-header";

export const metadata: Metadata = { title: "Không tìm thấy trang | Phòng trọ TP.HCM" };

/** Dùng cho mọi địa chỉ sai, và cho các trang gọi notFound() mà không có trang báo riêng. */
export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <p className="font-semibold text-muted">Lỗi 404</p>
      <h1 className="mt-1 text-2xl font-bold">Không tìm thấy trang này</h1>
      <p className="mt-2 text-muted">Địa chỉ có thể bị gõ sai hoặc chép thiếu, hoặc nội dung đã bị xóa. Bạn có thể bắt đầu lại từ đây:</p>
      <ul className="mt-6 flex flex-wrap gap-3">
        {NAV_LINKS.map(({ href, label }, i) => (
          <li key={href}>
            <Link href={href} className={`inline-flex h-12 items-center rounded-lg border border-brand px-5 font-semibold ${i === 0 ? "bg-brand text-white" : "bg-white text-brand"}`}>{label}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
