import type { Metadata } from "next";
import Link from "next/link";
import { MIN_IMAGES } from "@/core/listings/images";
import { getContainer, getDrafts, getOwnListings } from "@/server/container";
import { formatDate } from "../labels";
import { requirePage } from "../require-page";
import { ActionButton } from "../action-button";
import { removeDraftAction } from "./actions";
import { OwnListingRow } from "./own-listing-row";
import { parseStatus } from "./status-filter";
import { StatusNav } from "./status-nav";

export const metadata: Metadata = { title: "Tin của tôi | Phòng trọ TP.HCM" };

const newListingStyle = "inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white";

export default async function MyListingsPage({ searchParams }: PageProps<"/tin-cua-toi">) {
  const user = await requirePage("/tin-cua-toi");
  const { images } = getContainer();
  const [listings, drafts, { da_gui, da_sua, da_ghim, trang_thai }] = await Promise.all([getOwnListings().list(user.id), getDrafts().list(user.id), searchParams]);
  const selected = parseStatus(trang_thai);
  const shown = selected ? listings.filter(({ status }) => status === selected) : listings;
  const isEmpty = listings.length === 0 && drafts.length === 0;
  const notice = da_gui === "1" ? "Đã gửi. Tin của bạn đang chờ duyệt, được duyệt thì người thuê mới thấy."
    : da_sua === "1" ? "Đã lưu. Tin đang chờ duyệt lại, được duyệt thì người thuê mới thấy."
    : da_sua === "2" ? "Đã lưu. Thay đổi này không cần duyệt lại."
    : da_ghim === "1" ? "Đã lưu vị trí trên bản đồ." : "";
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Tin của tôi</h1>
        {!isEmpty && <Link href="/tin-cua-toi/dang-tin" className={newListingStyle}>Đăng tin mới</Link>}
      </div>
      {notice && <p role="status" className="mt-4 rounded-lg border border-brand bg-white p-4 font-medium text-brand">{notice}</p>}
      {isEmpty && (
        <div className="mt-6 rounded-lg border border-line bg-white p-5">
          <p className="text-lg font-bold">Bạn chưa có tin nào</p>
          <p className="mt-2">Trước khi đăng, bạn chuẩn bị sẵn:</p>
          <ul className="mt-1 list-disc pl-5">
            <li>Ít nhất {MIN_IMAGES} ảnh phòng</li>
            <li>Giá thuê, giá điện, giá nước</li>
            <li>Phường, xã và tên đường</li>
          </ul>
          <p className="mt-2 text-sm text-muted">Chưa đủ thì cứ lưu nháp rồi viết tiếp sau.</p>
          <Link href="/tin-cua-toi/dang-tin" className={`mt-4 ${newListingStyle}`}>Đăng tin đầu tiên</Link>
        </div>
      )}
      {/* Nhiều tin thì phần bản nháp nằm khuất phía dưới. */}
      {drafts.length > 0 && listings.length > 2 && (
        <a href="#ban-nhap" className="mt-2 inline-flex min-h-12 items-center font-medium text-brand underline">Có {drafts.length} bản nháp chưa gửi</a>
      )}
      {!isEmpty && <h2 className="mt-6 text-lg font-bold">Tin đã gửi</h2>}
      {!isEmpty && listings.length === 0 && <p className="mt-2 text-muted">Bạn chưa gửi tin nào.</p>}
      <StatusNav listings={listings} selected={selected} />
      {listings.length > 0 && shown.length === 0 && <p className="mt-3 text-muted">Không có tin nào ở trạng thái này.</p>}
      <ul className="mt-3 grid gap-3 empty:hidden">
        {shown.map((listing) => (
          <OwnListingRow key={listing.id} listing={listing} imageUrl={listing.coverImageKey && images.toPublicUrl(listing.coverImageKey)} />
        ))}
      </ul>
      {drafts.length > 0 && <h2 id="ban-nhap" className="mt-8 text-lg font-bold">Bản nháp</h2>}
      <ul className="mt-3 grid gap-3 empty:hidden">
        {drafts.map(({ id, title, updatedAt }) => {
          const name = title || "Chưa đặt tiêu đề";
          return (
            <li key={id} className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-white pl-4 pr-1">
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
