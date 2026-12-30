import type { Metadata } from "next";
import Link from "next/link";
import { LISTING_STATUSES } from "@/core/listings/types";
import { getReviews } from "@/server/container";
import { formatDate, formatNumber, listingStatusLabels } from "../labels";
import { LogList } from "../log-list";
import { primaryButton } from "../empty-state";
import { Icon } from "../icons";
import { AccountPage, PageHeader, SectionTitle, textLink, tile } from "../page-shell";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Tổng quan | Phòng trọ TP.HCM" };

export default async function OverviewPage() {
  const user = await requirePage("/tong-quan");
  const reviews = getReviews();
  const [{ byStatus, waitingSince, published, people }, actions] = await Promise.all([reviews.overview(), reviews.listActions({ limit: 5 })]);
  const waiting = byStatus.pending;
  return (
    <AccountPage page="/tong-quan" role={user.role}>
      <PageHeader title="Tổng quan">Chỉ tính tin và người dùng thật, không gồm phòng minh họa.</PageHeader>

      <section aria-labelledby="can-lam" className="card mt-6 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div>
        <h2 id="can-lam" className="text-xl font-bold tracking-tight">{waiting > 0 ? `${formatNumber(waiting)} tin chờ duyệt` : "Không có tin nào chờ duyệt"}</h2>
        {waitingSince && <p className="mt-1">Tin chờ lâu nhất gửi từ ngày {formatDate(waitingSince)}.</p>}
        </div>
        {waiting > 0 && <Link href="/duyet-tin" className={primaryButton}>Duyệt tin</Link>}
      </section>

      <SectionTitle>Tin theo trạng thái</SectionTitle>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {LISTING_STATUSES.map((status) => (
          <li key={status}>
            <Link href={`/quan-ly-tin?trang_thai=${status}`} className={tile}>
              <span className="block text-muted">{listingStatusLabels[status]}</span><span className="mt-1 block text-3xl font-bold tracking-tight">{formatNumber(byStatus[status])}</span>
            </Link>
          </li>
        ))}
      </ul>
      {byStatus.published > 0 && (
        <p className="mt-3 text-sm text-muted">
          Trong các tin đang hiển thị: {formatNumber(published.verified)} tin đã xác minh, {formatNumber(published.withoutLocation)} tin chưa có vị trí trên bản đồ.
        </p>
      )}

      <Link href="/thong-ke" className={textLink}>Xem thống kê theo tuần</Link>

      <SectionTitle>Người dùng</SectionTitle>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {([["Người thuê", people.renters], ["Chủ trọ", people.landlords]] as const).map(([label, total]) => (
          <div key={label} className="card p-5"><dt className="text-muted">{label}</dt><dd className="mt-1 text-3xl font-bold tracking-tight">{formatNumber(total)}</dd></div>
        ))}
      </dl>

      <Link href="/nguoi-dung" className={textLink}>Xem danh sách người dùng</Link>

      <SectionTitle>Thao tác gần đây</SectionTitle>
      {actions.length === 0 ? <p className="mt-2 text-muted">Chưa có thao tác nào.</p> : (
        <>
          <LogList entries={actions} />
          <Link href="/nhat-ky" className={textLink}>Xem toàn bộ nhật ký</Link>
        </>
      )}

      <SectionTitle>Hệ thống</SectionTitle>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4">
        <Link href="/tinh-trang" className={`${tile} flex items-center gap-3 font-semibold`}><Icon name="pulse" className="size-6" />Kiểm tra tình trạng hệ thống</Link>
        <Link href="/loi-he-thong" className={`${tile} flex items-center gap-3 font-semibold`}><Icon name="alert" className="size-6" />Xem lỗi hệ thống</Link>
      </div>
    </AccountPage>
  );
}
