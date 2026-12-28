import { getHomeListings, type HomeListing } from "@/core/listings/get-home-listings";
import { getContainer } from "@/server/container";
import { formatVnd, roomTypeLabels } from "./labels";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { total, items } = await getHomeListings(getContainer());

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">Tìm phòng trọ tại TP.HCM</h1>
      <p className="mt-3 text-muted">{total} phòng đang hiển thị quanh các trường đại học.</p>

      <h2 className="mt-10 text-xl font-semibold">Phòng mới đăng</h2>
      {items.length === 0 ? (
        <p className="mt-4 text-muted">Chưa có phòng nào. Chạy npm run db:seed để thêm dữ liệu mẫu.</p>
      ) : (
        <ul className="mt-4 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => <ListingCard key={item.id} listing={item} />)}
        </ul>
      )}
    </main>
  );
}

function ListingCard({ listing }: { listing: HomeListing }) {
  return (
    <li>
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
      <h3 className="mt-1 font-medium">{listing.title}</h3>
      <p className="mt-1 text-sm text-muted">{roomTypeLabels[listing.roomType]}, {listing.areaSqm} m²</p>
      <p className="text-sm text-muted">{listing.street}, {listing.ward} ({listing.legacyArea} cũ)</p>
      {listing.isVerified && <p className="mt-1 text-sm font-semibold text-brand">Đã xác minh</p>}
    </li>
  );
}
