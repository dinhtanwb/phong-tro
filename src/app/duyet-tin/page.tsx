import type { Metadata } from "next";
import Link from "next/link";
import { getContainer, getReviews } from "@/server/container";
import { formatDate, formatVnd } from "../labels";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Duyệt tin | Phòng trọ TP.HCM" };

export default async function ReviewPage({ searchParams }: PageProps<"/duyet-tin">) {
  await requirePage("/duyet-tin");
  const { images } = getContainer();
  const [listings, { da_duyet, tu_choi }] = await Promise.all([getReviews().listPending(), searchParams]);
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Duyệt tin</h1>
      {typeof da_duyet === "string" && (
        <p role="status" className="mt-4 rounded-lg border border-brand bg-white p-4 font-medium text-brand">
          Đã duyệt, người thuê thấy tin ngay. <Link href={`/phong/${encodeURIComponent(da_duyet)}`} className="underline">Xem tin</Link>
        </p>
      )}
      {tu_choi === "1" && (
        <p role="status" className="mt-4 rounded-lg border border-line bg-white p-4 font-medium">Đã từ chối tin và lưu lý do.</p>
      )}
      <p className="mt-2 text-muted">{listings.length === 0 ? "Không có tin nào chờ duyệt." : `Có ${listings.length} tin chờ duyệt, tin chờ lâu nhất ở trên.`}</p>
      <ul className="mt-4 grid gap-3 empty:hidden">
        {listings.map(({ id, title, monthlyRent, street, ward, landlordName, createdAt, coverImageKey }) => (
          <li key={id}>
            <Link href={`/duyet-tin/${id}`} className="flex gap-3 rounded-lg border border-line bg-white p-3 hover:text-brand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {coverImageKey && <img src={images.toPublicUrl(coverImageKey)} alt="" className="size-20 shrink-0 rounded-md object-cover" />}
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold">{title}</span>
                <span className="block text-sm">{formatVnd(monthlyRent)}/tháng</span>
                <span className="block break-words text-sm text-muted">{street}, {ward}</span>
                <span className="block break-words text-sm text-muted">{landlordName}, gửi ngày {formatDate(createdAt)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
