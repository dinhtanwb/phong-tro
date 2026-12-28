import Link from "next/link";
import { getListingPage, parsePage, type ListingCardData } from "@/core/listings/get-listing-page";
import { getContainer } from "@/server/container";
import { formatVnd, roomTypeLabels } from "./labels";

// Không dựng trang lúc build: dữ liệu phải luôn mới, và CI build không có DATABASE_URL.
export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { total, page, totalPages, items } = await getListingPage(getContainer(), parsePage((await searchParams).trang));

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">Tìm phòng trọ tại TP.HCM</h1>
      <p className="mt-3 text-muted">{total} phòng đang hiển thị quanh các trường đại học.</p>

      <h2 className="mt-10 text-xl font-semibold">Phòng mới đăng</h2>
      {total === 0 ? (
        <p className="mt-4 text-muted">Chưa có phòng nào đang hiển thị.</p>
      ) : items.length === 0 ? (
        <p className="mt-4 text-muted">
          Không có trang {page}. <Link href="/" className="font-semibold text-brand underline">Về trang đầu</Link>
        </p>
      ) : (
        <>
          <ul className="mt-4 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => <ListingCard key={item.id} listing={item} />)}
          </ul>
          {totalPages > 1 && <Pagination page={page} totalPages={totalPages} />}
        </>
      )}
    </main>
  );
}

const pageHref = (page: number) => (page === 1 ? "/" : `/?trang=${page}`);

function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
  const linkClass = "rounded-lg border border-line bg-white px-4 py-3 font-semibold text-brand hover:border-brand";
  return (
    <nav aria-label="Phân trang" className="mt-10 grid grid-cols-3 items-center">
      <div>{page > 1 && <Link href={pageHref(page - 1)} rel="prev" className={linkClass}>Trước</Link>}</div>
      <p className="text-center text-sm text-muted">Trang {page} / {totalPages}</p>
      <div className="text-right">
        {page < totalPages && <Link href={pageHref(page + 1)} rel="next" className={linkClass}>Sau</Link>}
      </div>
    </nav>
  );
}

function ListingCard({ listing }: { listing: ListingCardData }) {
  return (
    <li className="group relative">
      <div className="aspect-[4/3] overflow-hidden rounded-lg bg-line">
        {listing.coverImageUrl && (
          // Ảnh mẫu là SVG nhỏ, không cần bộ tối ưu ảnh.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.coverImageUrl} alt="" loading="lazy" className="size-full object-cover" />
        )}
      </div>
      <p className="mt-3 text-lg font-bold">
        {formatVnd(listing.monthlyRent)}
        <span className="text-sm font-normal text-muted">/tháng</span>
      </p>
      <h3 className="mt-1 font-medium group-hover:underline">
        {/* Lớp after phủ kín thẻ để bấm vào đâu cũng mở được phòng. */}
        <Link href={`/phong/${listing.id}`} className="after:absolute after:inset-0">{listing.title}</Link>
      </h3>
      <p className="mt-1 text-sm text-muted">{roomTypeLabels[listing.roomType]}, {listing.areaSqm} m²</p>
      <p className="text-sm text-muted">{listing.street}, {listing.ward} ({listing.legacyArea} cũ)</p>
      {listing.isVerified && <p className="mt-1 text-sm font-semibold text-brand">Đã xác minh</p>}
    </li>
  );
}
