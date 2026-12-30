import type { Metadata } from "next";
import Link from "next/link";
import { getContainer, getReviews } from "@/server/container";
import { ListingRows } from "../listing-rows";
import { AccountPage, Notice, PageHeader } from "../page-shell";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Duyệt tin | Phòng trọ TP.HCM" };

export default async function ReviewPage({ searchParams }: PageProps<"/duyet-tin">) {
  const user = await requirePage("/duyet-tin");
  const { images } = getContainer();
  const [listings, { da_duyet, tu_choi }] = await Promise.all([getReviews().listPending(), searchParams]);
  return (
    <AccountPage page="/duyet-tin" role={user.role}>
      <PageHeader title="Duyệt tin">{listings.length === 0 ? "Không có tin nào chờ duyệt." : `Có ${listings.length} tin chờ duyệt, tin chờ lâu nhất ở trên.`}</PageHeader>
      {typeof da_duyet === "string" && (
        <Notice>
          Đã duyệt, người thuê thấy tin ngay. <Link href={`/phong/${encodeURIComponent(da_duyet)}`} className="underline underline-offset-4">Xem tin</Link>
        </Notice>
      )}
      {tu_choi === "1" && (
        <Notice>Đã từ chối tin và lưu lý do.</Notice>
      )}
      <ListingRows items={listings.map(({ coverImageKey, ...listing }) => ({ ...listing, status: "pending", href: `/duyet-tin/${listing.id}`, imageUrl: coverImageKey && images.toPublicUrl(coverImageKey) }))} />
    </AccountPage>
  );
}
