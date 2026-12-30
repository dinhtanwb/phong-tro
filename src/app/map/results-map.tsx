"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ListingCardData } from "@/core/listings/listing-card-data";
import type { School } from "@/core/listings/types";
import { pointOf } from "@/core/geo";
import { formatDistance, formatMillion, formatSize, formatVnd, roomTypeLabels } from "../labels";
import { MapView, type MapMarker } from "./map-view";
import { Photo } from "../photo";

export function ResultsMap({ items, school, radiusKm }: {
  items: ListingCardData[]; school: School | undefined; radiusKm: number;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** Ghim đã mở phần tóm tắt bằng bàn phím, để quay lại đúng chỗ khi đóng. */
  const opener = useRef<Element>(null);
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
        label="Bản đồ kết quả" markers={markers} circle={circle} selectedId={selected?.id} onSelect={(id, byKeyboard) => {
          opener.current = byKeyboard ? document.activeElement : null;
          setSelectedId(id);
        }}
        className="h-[65dvh] min-h-80"
      />
      {missing > 0 && <p className="mt-3 text-sm text-muted">Có {missing} phòng chưa có vị trí nên không hiện trên bản đồ. Xem ở dạng danh sách để thấy đủ.</p>}
      <div aria-live="polite" className="mt-3">
        {selected ? (
          <Summary
            key={selected.id} listing={selected} opener={opener}
            onClose={() => {
              setSelectedId(null);
              if (opener.current instanceof HTMLElement) opener.current.focus();
            }}
          />
        ) : (
          <p className="text-sm text-muted">Bấm vào mức giá để xem tóm tắt phòng, bấm vào số phòng để phóng to.</p>
        )}
      </div>
    </div>
  );
}

function Summary({ listing, opener, onClose }: { listing: ListingCardData; opener: React.RefObject<Element | null>; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // Mở bằng bàn phím thì đi thẳng tới phần tóm tắt, không phải Tab qua hết các ghim còn lại.
  useEffect(() => {
    if (opener.current) ref.current?.focus();
  }, [opener]);
  return (
    <div ref={ref} tabIndex={-1} className="flex gap-4 card p-3">
      {listing.coverImageUrl && (
        <Photo src={listing.coverImageUrl} alt="" sizes="112px" className="size-24 shrink-0 rounded-md object-cover sm:size-28" />
      )}
      <div className="min-w-0 flex-1">
        <p className="font-bold">{formatVnd(listing.monthlyRent)}<span className="text-sm font-normal text-muted">/tháng</span></p>
        <p className="font-medium">{listing.title}</p>
        <p className="text-sm text-muted">
          {roomTypeLabels[listing.roomType]}, {listing.bedrooms} phòng ngủ, {formatSize(listing.areaSqm)}
          {listing.distanceKm !== null && `, cách trường ${formatDistance(listing.distanceKm)}`}
        </p>
        <div className="mt-1 flex gap-5">
          <Link href={`/phong/${listing.id}`} className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Xem phòng</Link>
          <button type="button" onClick={onClose} className="min-h-11 cursor-pointer text-muted hover:underline">Đóng</button>
        </div>
      </div>
    </div>
  );
}
