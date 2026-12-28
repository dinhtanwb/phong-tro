"use client";

import { useEffect, useState } from "react";
import type { ListingCardData } from "@/core/listings/listing-card-data";
import { ListingCard } from "./listing-card";
import { clearViewed, useViewed } from "./viewed";

const SHOWN = 3;

export function RecentlyViewed() {
  const query = useViewed().slice(0, SHOWN * 2).map((id) => `id=${encodeURIComponent(id)}`).join("&");
  const [items, setItems] = useState<ListingCardData[]>([]);

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    fetch(`/api/phong?${query}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : []))
      .then((data: ListingCardData[]) => setItems(data))
      // Phần phụ của trang: tải lỗi thì không hiện, không làm hỏng danh sách chính.
      .catch(() => {});
    return () => controller.abort();
  }, [query]);

  if (!query || items.length === 0) return null;
  return (
    <section className="mt-14 border-t border-line pt-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">Phòng đã xem gần đây</h2>
        <button type="button" onClick={clearViewed} className="min-h-11 text-sm font-semibold text-brand hover:underline">
          Xóa lịch sử
        </button>
      </div>
      <ul className="mt-4 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {items.slice(0, SHOWN).map((item) => <ListingCard key={item.id} listing={item} showViewed={false} />)}
      </ul>
    </section>
  );
}
