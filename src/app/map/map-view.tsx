"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Point } from "@/core/geo";

// Máy chủ miễn phí của OpenStreetMap, chỉ hợp với bản demo ít người dùng. Đổi dịch vụ thì sửa tại đây.
const TILES = {
  url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  maxZoom: 19,
};

export type MapMarker = Point & { id: string; label: string; title: string; kind: "listing" | "place" };
export type MapCircle = Point & { radiusKm: number };

type MapViewProps = {
  label: string;
  markers: MapMarker[];
  circle?: MapCircle;
  selectedId?: string;
  onSelect?: (id: string) => void;
  /** Bản đồ nhỏ nằm giữa trang: trên điện thoại, vuốt một ngón vẫn cuộn trang, hai ngón mới phóng to. */
  embedded?: boolean;
  className: string;
};

export function MapView({ label, markers, circle, selectedId, onSelect, embedded = false, className }: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);
  const [failed, setFailed] = useState(false);
  const select = useEffectEvent((id: string) => onSelect?.(id));

  useEffect(() => {
    let map: Leaflet.Map | undefined;
    let cancelled = false;
    // Leaflet cần có window nên chỉ nạp trên trình duyệt.
    import("leaflet")
      .then((L) => {
        if (cancelled || !container.current) return;
        map = L.map(container.current, { scrollWheelZoom: false, dragging: !(embedded && L.Browser.mobile) });
        L.tileLayer(TILES.url, { attribution: TILES.attribution, maxZoom: TILES.maxZoom }).addTo(map);
        setLoaded({ L, map });
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      setLoaded(null);
      map?.remove();
    };
  }, [embedded]);

  useEffect(() => {
    if (!loaded) return;
    const { L, map } = loaded;
    const layer = L.layerGroup();
    const bounds = L.latLngBounds([]);

    if (circle) {
      const ring = L.circle([circle.latitude, circle.longitude], { radius: circle.radiusKm * 1000, className: "map-ring" });
      layer.addLayer(ring);
      bounds.extend(L.latLng(circle.latitude, circle.longitude).toBounds(circle.radiusKm * 2000));
    }
    for (const marker of markers) {
      const pin = document.createElement("span");
      pin.className = `map-pin map-pin-${marker.kind}`;
      pin.textContent = marker.label;
      pin.dataset.id = marker.id;
      const icon = L.divIcon({ className: "", html: pin, iconSize: [0, 0] });
      L.marker([marker.latitude, marker.longitude], {
        icon, title: marker.title, interactive: marker.kind === "listing", keyboard: marker.kind === "listing", riseOnHover: true,
      })
        .on("click", () => select(marker.id))
        .addTo(layer);
      bounds.extend([marker.latitude, marker.longitude]);
    }

    layer.addTo(map);
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16, animate: false });
    return () => {
      layer.remove();
    };
  }, [loaded, markers, circle]);

  useEffect(() => {
    if (!loaded) return;
    // Chỉ đổi màu ghim, không vẽ lại, để bản đồ giữ nguyên vị trí đang xem.
    for (const pin of loaded.map.getPane("markerPane")?.querySelectorAll<HTMLElement>(".map-pin") ?? []) {
      pin.classList.toggle("map-pin-selected", pin.dataset.id === selectedId);
    }
  }, [loaded, markers, circle, selectedId]);

  // isolate: các lớp của Leaflet có z-index cao, không để chúng đè lên phần khác của trang.
  return (
    <div className={`relative isolate overflow-hidden rounded-lg border border-line bg-line ${className}`}>
      <div ref={container} role="region" aria-label={label} className="size-full" />
      {failed && <p className="absolute inset-0 grid place-items-center p-4 text-center">Không tải được bản đồ. Bạn tải lại trang để thử lại.</p>}
    </div>
  );
}
