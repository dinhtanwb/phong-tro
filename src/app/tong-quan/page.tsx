import type { Metadata } from "next";
import Link from "next/link";
import { LISTING_STATUSES } from "@/core/listings/types";
import { getReviews } from "@/server/container";
import { formatDate, formatNumber, listingStatusLabels } from "../labels";
import { LogList } from "../log-list";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Tổng quan | Phòng trọ TP.HCM" };

const linkStyle = "inline-flex min-h-12 items-center font-semibold text-brand underline";

export default async function OverviewPage() {
  await requirePage("/tong-quan");
  const reviews = getReviews();
  const [{ byStatus, waitingSince, published, people }, actions] = await Promise.all([reviews.overview(), reviews.listActions({ limit: 5 })]);
  const waiting = byStatus.pending;
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Tổng quan</h1>
      <p className="mt-2 text-muted">Chỉ tính tin và người dùng thật, không gồm phòng minh họa.</p>

      <section aria-labelledby="can-lam" className="mt-6 rounded-lg border border-line bg-white p-4">
        <h2 id="can-lam" className="text-lg font-bold">{waiting > 0 ? `${formatNumber(waiting)} tin chờ duyệt` : "Không có tin nào chờ duyệt"}</h2>
        {waitingSince && <p className="mt-1">Tin chờ lâu nhất gửi từ ngày {formatDate(waitingSince)}.</p>}
        {waiting > 0 && <Link href="/duyet-tin" className="mt-3 inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Duyệt tin</Link>}
      </section>

      <h2 className="mt-8 text-lg font-bold">Tin theo trạng thái</h2>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {LISTING_STATUSES.map((status) => (
          <li key={status}>
            <Link href={`/quan-ly-tin?trang_thai=${status}`} className="flex min-h-12 items-center justify-between gap-4 hover:text-brand hover:underline">
              <span>{listingStatusLabels[status]}</span><span className="font-semibold">{formatNumber(byStatus[status])}</span>
            </Link>
          </li>
        ))}
      </ul>
      {byStatus.published > 0 && (
        <p className="mt-2 text-sm text-muted">
          Trong các tin đang hiển thị: {formatNumber(published.verified)} tin đã xác minh, {formatNumber(published.withoutLocation)} tin chưa có vị trí trên bản đồ.
        </p>
      )}

      <Link href="/thong-ke" className={linkStyle}>Xem thống kê theo tuần</Link>

      <h2 className="mt-8 text-lg font-bold">Người dùng</h2>
      <dl className="mt-2 divide-y divide-line border-y border-line">
        {([["Người thuê", people.renters], ["Chủ trọ", people.landlords]] as const).map(([label, total]) => (
          <div key={label} className="flex min-h-12 items-center justify-between gap-4"><dt>{label}</dt><dd className="font-semibold">{formatNumber(total)}</dd></div>
        ))}
      </dl>

      <Link href="/nguoi-dung" className={linkStyle}>Xem danh sách người dùng</Link>

      <h2 className="mt-8 text-lg font-bold">Thao tác gần đây</h2>
      {actions.length === 0 ? <p className="mt-2 text-muted">Chưa có thao tác nào.</p> : (
        <>
          <LogList entries={actions} />
          <Link href="/nhat-ky" className={linkStyle}>Xem toàn bộ nhật ký</Link>
        </>
      )}

      <h2 className="mt-8 text-lg font-bold">Hệ thống</h2>
      <div className="grid justify-items-start">
        <Link href="/tinh-trang" className={linkStyle}>Kiểm tra tình trạng hệ thống</Link>
        <Link href="/loi-he-thong" className={linkStyle}>Xem lỗi hệ thống</Link>
      </div>
    </main>
  );
}
