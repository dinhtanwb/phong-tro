import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, primaryButton } from "../empty-state";

export const metadata: Metadata = { title: "Đã xóa tài khoản | Phòng trọ TP.HCM" };

export default function AccountDeletedPage() {
  return (
    <EmptyState isPage icon="check" title="Đã xóa tài khoản">
      <p className="text-muted">Bạn vẫn tìm và xem phòng được mà không cần tài khoản.</p>
      <Link href="/" className={`mt-2 ${primaryButton}`}>Tìm phòng</Link>
    </EmptyState>
  );
}
