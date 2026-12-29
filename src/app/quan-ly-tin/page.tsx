import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { LISTING_STATUSES } from "@/core/listings/types";
import { getContainer, getReviews } from "@/server/container";
import { formatDate, formatVnd, listingStatusLabels } from "../labels";
import { requirePage } from "../require-page";
import { parseStatus } from "../tin-cua-toi/status-filter";

export const metadata: Metadata = { title: "Quản lý tin | Phòng trọ TP.HCM" };

const LIMIT = 50;

export default async function ManageListingsPage({ searchParams }: PageProps<"/quan-ly-tin">) {
  await requirePage("/quan-ly-tin");
  const { tim, trang_thai } = await searchParams;
  const text = typeof tim === "string" ? tim.trim().slice(0, 200) : "";
  const status = parseStatus(trang_thai);
  const { images } = getContainer();
  const { items, total } = await getReviews().search({ text, status, limit: LIMIT });
  const isFiltered = text !== "" || status !== undefined;
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Quản lý tin</h1>
      <Form action="/quan-ly-tin" role="search" className="mt-4">
        <label htmlFor="tim" className="text-sm font-medium">Tiêu đề, tên hoặc số điện thoại chủ trọ</label>
        <div className="mt-1 flex gap-2">
          <input key={text} id="tim" name="tim" type="search" defaultValue={text} maxLength={200} aria-describedby="tim-ghi-chu" className="h-12 min-w-0 flex-1 rounded-lg border border-line bg-white px-3 text-base text-ink" />
          <button className="h-12 shrink-0 rounded-lg bg-brand px-5 font-semibold text-white">Tìm</button>
        </div>
        <label htmlFor="trang-thai" className="mt-3 block text-sm font-medium">Trạng thái</label>
        <select key={status} id="trang-thai" name="trang_thai" defaultValue={status ?? ""} className="mt-1 h-12 w-full rounded-lg border border-line bg-white px-3 text-base text-ink">
          <option value="">Tất cả</option>
          {LISTING_STATUSES.map((value) => <option key={value} value={value}>{listingStatusLabels[value]}</option>)}
        </select>
        <p id="tim-ghi-chu" className="mt-1 text-sm text-muted">Gõ không dấu cũng được. Không gồm phòng minh họa.</p>
      </Form>
      <p role="status" className="mt-6 text-muted">
        {total === 0 ? (isFiltered ? "Không có tin nào khớp." : "Chưa có tin nào.") : `${isFiltered ? `Tìm thấy ${total} tin` : `Có ${total} tin`}, tin mới nhất ở trên.`}
        {total > items.length && ` Đang hiện ${items.length} tin, bạn gõ thêm chữ để thu hẹp.`}
      </p>
      <ul className="mt-3 grid gap-3 empty:hidden">
        {items.map(({ id, title, status, monthlyRent, street, ward, landlordName, createdAt, coverImageKey }) => (
          <li key={id}>
            <Link href={status === "pending" ? `/duyet-tin/${id}` : `/quan-ly-tin/${id}`} className="flex gap-3 rounded-lg border border-line bg-white p-3 hover:text-brand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {coverImageKey && <img src={images.toPublicUrl(coverImageKey)} alt="" className="size-20 shrink-0 rounded-md object-cover" />}
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold">{title}</span>
                <span className="block text-sm">{formatVnd(monthlyRent)}/tháng</span>
                <span className="block break-words text-sm text-muted">{street}, {ward}</span>
                <span className="block break-words text-sm text-muted">{landlordName}, gửi ngày {formatDate(createdAt)}</span>
                <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${status === "published" ? "border-brand text-brand" : "border-line text-ink"}`}>{listingStatusLabels[status]}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
