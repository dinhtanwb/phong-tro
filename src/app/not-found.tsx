import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "./empty-state";
import { NAV_LINKS } from "./site-header";

export const metadata: Metadata = { title: "Không tìm thấy trang | Phòng trọ TP.HCM" };

/** Dùng cho mọi địa chỉ sai, và cho các trang gọi notFound() mà không có trang báo riêng. */
export default function NotFoundPage() {
  return (
    <EmptyState isPage icon="search" title="Không tìm thấy trang này">
      <p className="text-muted">Địa chỉ có thể bị gõ sai hoặc chép thiếu, hoặc nội dung đã bị xóa. Bạn có thể bắt đầu lại từ đây:</p>
      <ul className="mt-2 flex flex-wrap justify-center gap-3">
        {NAV_LINKS.map(({ href, label }, i) => (
          <li key={href}>
            <Link href={href} className={`inline-flex h-12 items-center rounded-lg border px-5 font-semibold ${i === 0 ? "border-brand bg-brand text-white" : "border-ink bg-white text-ink hover:bg-paper"}`}>{label}</Link>
          </li>
        ))}
      </ul>
    </EmptyState>
  );
}
