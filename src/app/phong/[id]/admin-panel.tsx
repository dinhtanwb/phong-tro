import Link from "next/link";
import type { ListingDetailData } from "@/core/listings/get-listing-detail";
import { getCurrentUser } from "@/server/session";
import { ActionButton } from "../../action-button";
import { unverifyListingAction, verifyListingAction } from "./admin-actions";

/** Chỉ admin thấy. Phòng minh họa không có thật nên không xác minh được. */
export async function AdminPanel({ listing: { id, title, isVerified, updatedAt, contact } }: { listing: ListingDetailData }) {
  const user = await getCurrentUser().catch(() => null);
  if (user?.role !== "admin" || contact.status === "sample") return null;
  return (
    <section aria-label="Dành cho admin" className="mt-4 card p-4">
      <p className="font-semibold">Dành cho admin</p>
      <p className="mt-1 text-sm text-muted">{isVerified ? "Tin đang có nhãn Đã xác minh." : "Chỉ gắn nhãn khi đã kiểm tra phòng có thật tại địa chỉ này."}</p>
      <div className="-mx-3">
        {isVerified ? (
          <ActionButton
            action={unverifyListingAction.bind(null, id)} label="Gỡ nhãn Đã xác minh" name={title} pendingText="Đang gỡ…" danger
            confirmText="Gỡ nhãn Đã xác minh của tin này?"
          />
        ) : (
          <ActionButton
            action={verifyListingAction.bind(null, id, updatedAt.getTime())} label="Gắn nhãn Đã xác minh" name={title} pendingText="Đang gắn…"
            confirmText="Bạn đã kiểm tra phòng này có thật tại địa chỉ ghi trong tin?"
          />
        )}
      </div>
      <Link href={`/quan-ly-tin/${id}`} className="inline-flex min-h-12 items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Mở trong Quản lý tin để ẩn tin hoặc xem nhật ký</Link>
    </section>
  );
}
