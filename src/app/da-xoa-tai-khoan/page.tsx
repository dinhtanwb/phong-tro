import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Đã xóa tài khoản | Phòng trọ TP.HCM" };

export default function AccountDeletedPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-2xl font-bold">Đã xóa tài khoản</h1>
      <p className="mt-2 text-muted">Bạn vẫn tìm và xem phòng được mà không cần tài khoản.</p>
      <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Tìm phòng</Link>
    </main>
  );
}
