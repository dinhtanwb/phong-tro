import Link from "next/link";
import type { ListingCardData } from "@/core/listings/listing-card-data";
import { formatDistance, formatSize, formatVnd, formatWard, roomTypeLabels } from "./labels";
import { SaveButton } from "./save-button";
import { VerifiedBadge } from "./verified-badge";
import { ViewedBadge } from "./viewed-badge";
import { Photo } from "./photo";

/** `note` hiện ngay dưới giá. `children` nằm cuối thẻ và bấm được. */
export function ListingCard({ listing, showViewed = true, note, children }: { listing: ListingCardData; showViewed?: boolean; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <li className="group relative flex min-w-0 flex-col">
      <div className="aspect-square overflow-hidden rounded-2xl bg-line">
        {listing.coverImageUrl && (
          <Photo src={listing.coverImageUrl} alt="" sizes="(min-width: 1280px) 290px, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw" className="size-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105" />
        )}
      </div>
      <div className="absolute top-3 left-3 flex max-w-[calc(100%-4.5rem)] flex-wrap gap-1.5">
        {listing.isVerified && <VerifiedBadge onPhoto />}
        {listing.isNew && <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold shadow-sm">Mới đăng</span>}
        {showViewed && <ViewedBadge id={listing.id} />}
      </div>
      <SaveButton id={listing.id} title={listing.title} compact />
      <div className="flex flex-1 flex-col pt-3 text-[0.9375rem] leading-snug">
        <h3 className="line-clamp-2 font-semibold">
          {/* Lớp after phủ kín thẻ để bấm vào đâu cũng mở được phòng. */}
          <Link href={`/phong/${listing.id}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-ink">{listing.title}</Link>
        </h3>
        <p className="mt-1 truncate text-muted">{listing.street}, {formatWard(listing)}</p>
        <p className="mt-0.5 text-muted">
          {roomTypeLabels[listing.roomType]}, <span aria-hidden>{listing.bedrooms} PN</span><span className="sr-only">{listing.bedrooms} phòng ngủ</span>, {formatSize(listing.areaSqm)}
        </p>
        {listing.distanceKm !== null && <p className="mt-0.5 text-muted">Cách trường {formatDistance(listing.distanceKm)} đường chim bay</p>}
        <p className="mt-1.5 text-base"><span className="font-bold">{formatVnd(listing.monthlyRent)}</span>/tháng</p>
        {note}
        {children && <div className="relative z-10 mt-auto pt-3">{children}</div>}
      </div>
    </li>
  );
}
