import type { Metadata } from "next";
import Link from "next/link";
import { getContainer, getDrafts, getOwnListings } from "@/server/container";
import { formatDate } from "../labels";
import { requirePage } from "../require-page";
import { ActionButton } from "../action-button";
import { removeDraftAction } from "./actions";
import { OwnListingRow } from "./own-listing-row";
import { parseStatus } from "./status-filter";
import { StatusNav } from "./status-nav";

export const metadata: Metadata = { title: "Tin của tôi | Phòng trọ TP.HCM" };

export default async function MyListingsPage({ searchParams }: PageProps<"/tin-cua-toi">) {
  const user = await requirePage("/tin-cua-toi");
  const { images } = getContainer();
  const [listings, drafts, { da_gui, da_sua, da_ghim, trang_thai }] = await Promise.all([getOwnListings().list(user.id), getDrafts().list(user.id), searchParams]);
  const selected = parseStatus(trang_thai);
  const shown = selected ? listings.filter(({ status }) => status === selected) : listings;
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Tin của tôi</h1>
      {da_gui === "1" && (
        <p role="status" className="mt-4 rounded-lg border border-brand bg-white p-4 font-medium text-brand">Đã gửi. Tin của bạn đang chờ duyệt, được duyệt thì người thuê mới thấy.</p>
      )}
      {da_sua === "1" && (
        <p role="status" className="mt-4 rounded-lg border border-brand bg-white p-4 font-medium text-brand">Đã lưu. Tin đang chờ duyệt lại, được duyệt thì người thuê mới thấy.</p>
      )}
      {da_ghim === "1" && (
        <p role="status" className="mt-4 rounded-lg border border-brand bg-white p-4 font-medium text-brand">Đã lưu vị trí trên bản đồ.</p>
      )}
      {da_sua === "2" && (
        <p role="status" className="mt-4 rounded-lg border border-brand bg-white p-4 font-medium text-brand">Đã lưu. Thay đổi này không cần duyệt lại.</p>
      )}
      <Link href="/tin-cua-toi/dang-tin" className="mt-6 inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Đăng tin mới</Link>
      <h2 className="mt-8 text-lg font-bold">Tin đã gửi</h2>
      {listings.length === 0 && <p className="mt-2 text-muted">Bạn chưa gửi tin nào.</p>}
      <StatusNav listings={listings} selected={selected} />
      {listings.length > 0 && shown.length === 0 && <p className="mt-3 text-muted">Không có tin nào ở trạng thái này.</p>}
      <ul className="mt-3 grid gap-3 empty:hidden">
        {shown.map((listing) => (
          <OwnListingRow key={listing.id} listing={listing} imageUrl={listing.coverImageKey && images.toPublicUrl(listing.coverImageKey)} />
        ))}
      </ul>
      <h2 className="mt-8 text-lg font-bold">Bản nháp</h2>
      {drafts.length === 0 && <p className="mt-2 text-muted">Bạn chưa có bản nháp nào.</p>}
      <ul className="mt-3 grid gap-3 empty:hidden">
        {drafts.map(({ id, title, updatedAt }) => {
          const name = title || "Chưa đặt tiêu đề";
          return (
            <li key={id} className="flex items-center gap-2 rounded-lg border border-line bg-white pl-4 pr-1">
              <Link href={`/tin-cua-toi/dang-tin/${id}`} className="min-w-0 flex-1 py-3 hover:text-brand">
                <span className="block break-words font-semibold">{name}</span>
                <span className="block text-sm text-muted">Sửa lần cuối {formatDate(updatedAt)}, bấm để viết tiếp</span>
              </Link>
              <ActionButton
                action={removeDraftAction.bind(null, id)} label="Xóa" name={`bản nháp ${name}`} pendingText="Đang xóa…" danger
                confirmText={`Xóa bản nháp "${name}"? Không khôi phục được.`}
              />
            </li>
          );
        })}
      </ul>
    </main>
  );
}
