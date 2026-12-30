import type { Metadata } from "next";
import { LISTING_STATUSES } from "@/core/listings/types";
import { getContainer, getReviews } from "@/server/container";
import { listingStatusLabels } from "../labels";
import { ListingRows } from "../listing-rows";
import { AccountPage, PageHeader } from "../page-shell";
import { requirePage } from "../require-page";
import { SearchPill } from "../search-pill";
import { segment, segmentLabel, segmentSelect } from "../search-styles";
import { parseStatus } from "../tin-cua-toi/status-filter";

export const metadata: Metadata = { title: "Quản lý tin | Phòng trọ TP.HCM" };

const LIMIT = 50;

export default async function ManageListingsPage({ searchParams }: PageProps<"/quan-ly-tin">) {
  const user = await requirePage("/quan-ly-tin");
  const { tim, trang_thai } = await searchParams;
  const text = typeof tim === "string" ? tim.trim().slice(0, 200) : "";
  const status = parseStatus(trang_thai);
  const { images } = getContainer();
  const { items, total } = await getReviews().search({ text, status, limit: LIMIT });
  const isFiltered = text !== "" || status !== undefined;
  return (
    <AccountPage page="/quan-ly-tin" role={user.role}>
      <PageHeader title="Quản lý tin" />
      <SearchPill action="/quan-ly-tin" label="Tiêu đề, tên hoặc số điện thoại chủ trọ" text={text} hint="Gõ không dấu cũng được. Không gồm phòng minh họa.">
        <label className={segment}>
          <span className={segmentLabel}>Trạng thái</span>
          <select key={status} name="trang_thai" defaultValue={status ?? ""} className={segmentSelect}>
            <option value="">Tất cả</option>
            {LISTING_STATUSES.map((value) => <option key={value} value={value}>{listingStatusLabels[value]}</option>)}
          </select>
        </label>
      </SearchPill>
      <p role="status" className="mt-6 text-muted">
        {total === 0 ? (isFiltered ? "Không có tin nào khớp." : "Chưa có tin nào.") : `${isFiltered ? `Tìm thấy ${total} tin` : `Có ${total} tin`}, tin mới nhất ở trên.`}
        {total > items.length && ` Đang hiện ${items.length} tin, bạn gõ thêm chữ để thu hẹp.`}
      </p>
      <ListingRows items={items.map(({ coverImageKey, ...listing }) => ({ ...listing, href: `/${listing.status === "pending" ? "duyet-tin" : "quan-ly-tin"}/${listing.id}`, imageUrl: coverImageKey && images.toPublicUrl(coverImageKey) }))} />
    </AccountPage>
  );
}
