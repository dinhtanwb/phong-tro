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
    <li className="group relative min-w-0">
      <div className="aspect-[4/3] overflow-hidden rounded-lg bg-line">
        {listing.coverImageUrl && (
          <Photo src={listing.coverImageUrl} alt="" sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="size-full object-cover" />
        )}
      </div>
      <div className="absolute top-2 left-2 flex gap-2">
        {listing.isNew && <span className="rounded-md bg-brand px-2 py-1 text-xs font-semibold text-white">Mới đăng</span>}
        {showViewed && <ViewedBadge id={listing.id} />}
      </div>
      <SaveButton id={listing.id} title={listing.title} compact />
      <p className="mt-3 text-lg font-bold">
        {formatVnd(listing.monthlyRent)}
        <span className="text-sm font-normal text-muted">/tháng</span>
      </p>
      {note}
      <h3 className="mt-1 font-medium group-hover:underline">
        {/* Lớp after phủ kín thẻ để bấm vào đâu cũng mở được phòng. */}
        <Link href={`/phong/${listing.id}`} className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-ink">{listing.title}</Link>
      </h3>
      <p className="mt-1 text-sm text-muted">
        {roomTypeLabels[listing.roomType]}, {listing.bedrooms} phòng ngủ, {formatSize(listing.areaSqm)}
      </p>
      <p className="text-sm text-muted">{listing.street}, {formatWard(listing)}</p>
      {listing.distanceKm !== null && (
        <p className="mt-1 text-sm font-medium">Cách trường {formatDistance(listing.distanceKm)} đường chim bay</p>
      )}
      {listing.isVerified && <p className="mt-2"><VerifiedBadge /></p>}
      {children && <div className="relative z-10 mt-2">{children}</div>}
    </li>
  );
}
