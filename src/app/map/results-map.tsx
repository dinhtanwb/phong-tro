"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ListingCardData } from "@/core/listings/listing-card-data";
import type { School } from "@/core/listings/types";
import { pointOf } from "@/core/geo";
import { formatDistance, formatMillion, formatSize, formatVnd, roomTypeLabels } from "../labels";
import { MapView, type MapMarker } from "./map-view";

export function ResultsMap({ items, school, radiusKm }: {
  items: ListingCardData[]; school: School | undefined; radiusKm: number;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Đổi bộ lọc làm phòng đang chọn biến mất thì phần tóm tắt cũng tự ẩn.
  const selected = items.find((item) => item.id === selectedId);

  const markers = useMemo(() => {
    const result: MapMarker[] = items.flatMap((item) => {
      const point = pointOf(item);
      return point ? [{ id: item.id, title: item.title, ...point, label: formatMillion(item.monthlyRent), kind: "listing" }] : [];
    });
    if (school) {
      const { code, name, latitude, longitude } = school;
      result.push({ id: code, title: name, label: name, latitude, longitude, kind: "place" });
    }
    return result;
  }, [items, school]);
  const circle = useMemo(
    () => (school ? { latitude: school.latitude, longitude: school.longitude, radiusKm } : undefined),
    [school, radiusKm],
  );
  const missing = items.filter((item) => !pointOf(item)).length;

  return (
    <div className="mt-5">
      <MapView
        label="Bản đồ kết quả" markers={markers} circle={circle} selectedId={selected?.id} onSelect={setSelectedId}
        className="h-[65dvh] min-h-80"
      />
      {missing > 0 && <p className="mt-3 text-sm text-muted">Có {missing} phòng chưa có vị trí nên không hiện trên bản đồ. Xem ở dạng danh sách để thấy đủ.</p>}
      <div aria-live="polite" className="mt-3">
        {selected ? <Summary listing={selected} onClose={() => setSelectedId(null)} /> : (
          <p className="text-sm text-muted">Bấm vào mức giá để xem tóm tắt phòng, bấm vào số phòng để phóng to.</p>
        )}
      </div>
    </div>
  );
}

function Summary({ listing, onClose }: { listing: ListingCardData; onClose: () => void }) {
  return (
    <div className="flex gap-4 rounded-lg border border-line bg-white p-3">
      {listing.coverImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={listing.coverImageUrl} alt="" className="size-24 shrink-0 rounded-md object-cover sm:size-28" />
      )}
      <div className="min-w-0 flex-1">
        <p className="font-bold">{formatVnd(listing.monthlyRent)}<span className="text-sm font-normal text-muted">/tháng</span></p>
        <p className="font-medium">{listing.title}</p>
        <p className="text-sm text-muted">
          {roomTypeLabels[listing.roomType]}, {listing.bedrooms} phòng ngủ, {formatSize(listing.areaSqm)}
          {listing.distanceKm !== null && `, cách trường ${formatDistance(listing.distanceKm)}`}
        </p>
        <div className="mt-1 flex gap-5">
          <Link href={`/phong/${listing.id}`} className="py-2 font-semibold text-brand underline">Xem phòng</Link>
          <button type="button" onClick={onClose} className="py-2 text-muted hover:underline">Đóng</button>
        </div>
      </div>
    </div>
  );
}
