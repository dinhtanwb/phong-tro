import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, primaryButton } from "../empty-state";

export const metadata: Metadata = { title: "Không có quyền xem | Phòng trọ TP.HCM" };

export default function WrongRolePage() {
  return (
    <EmptyState isPage icon="lock" title="Tài khoản của bạn không xem được trang này">
      <p className="text-muted">Trang này dành cho vai trò khác. Bạn có thể đăng xuất rồi đăng nhập bằng tài khoản phù hợp.</p>
      <Link href="/" className={`mt-2 ${primaryButton}`}>Tìm phòng</Link>
    </EmptyState>
  );
}
