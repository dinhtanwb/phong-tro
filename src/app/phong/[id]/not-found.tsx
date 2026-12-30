import Link from "next/link";
import { EmptyState, primaryButton } from "../../empty-state";

export default function ListingNotFound() {
  return (
    <EmptyState isPage icon="home" title="Không tìm thấy phòng này">
      <p className="text-muted">Phòng có thể đã được thuê hoặc tin không còn hiển thị.</p>
      <Link href="/" className={`mt-2 ${primaryButton}`}>Xem phòng khác</Link>
    </EmptyState>
  );
}
