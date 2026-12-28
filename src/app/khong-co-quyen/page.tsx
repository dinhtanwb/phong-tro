import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Không có quyền xem | Phòng trọ TP.HCM" };

export default function WrongRolePage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-2xl font-bold">Tài khoản của bạn không xem được trang này</h1>
      <p className="mt-2 text-muted">Trang này dành cho vai trò khác. Bạn có thể đăng xuất rồi đăng nhập bằng tài khoản phù hợp.</p>
      <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Tìm phòng</Link>
    </main>
  );
}
