"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Point } from "@/core/geo";
import { groupPins } from "./group-pins";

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
  const getSelectedId = useEffectEvent(() => selectedId);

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
    const bounds = L.latLngBounds(markers.map(({ latitude, longitude }) => [latitude, longitude]));
    if (circle) bounds.extend(L.latLng(circle.latitude, circle.longitude).toBounds(circle.radiusKm * 2000));
    if (!bounds.isValid()) return;
    map.fitBounds(bounds, { padding: [20, 32], maxZoom: 16, animate: false });

    const ring = circle && L.circle([circle.latitude, circle.longitude], { radius: circle.radiusKm * 1000, className: "map-ring" }).addTo(map);
    const pins = L.layerGroup().addTo(map);

    function addPin(at: MapMarker, options: { label: string; title: string; ids: string[]; onClick?: () => void; lift?: number }) {
      const { label, title, ids, onClick, lift = 0 } = options;
      const element = document.createElement("span");
      element.className = `map-pin map-pin-${at.kind}`;
      element.textContent = label;
      element.dataset.ids = ids.join(" ");
      element.classList.toggle("map-pin-selected", ids.includes(getSelectedId() ?? ""));
      const icon = L.divIcon({ className: "", html: element, iconSize: [0, 0], iconAnchor: [0, lift] });
      const interactive = onClick !== undefined;
      const marker = L.marker([at.latitude, at.longitude], { icon, title, interactive, keyboard: interactive, riseOnHover: true }).addTo(pins);
      if (onClick) {
        marker.on("click", onClick);
        marker.on("keypress", (event) => {
          if ((event as Leaflet.LeafletKeyboardEvent).originalEvent.key === "Enter") onClick();
        });
      }
    }

    // Vẽ lại sau mỗi lần phóng to, thu nhỏ, vì khoảng cách giữa các ghim trên màn hình đã đổi.
    function draw() {
      pins.clearLayers();
      const zoom = map.getZoom();
      const placed = markers.map((marker) => ({ marker, ...pixel(marker, zoom) }));
      for (const { marker } of placed.filter(({ marker }) => marker.kind === "place")) {
        addPin(marker, { label: marker.label, title: marker.title, ids: [marker.id] });
      }
      for (const group of groupPins(placed.filter(({ marker }) => marker.kind === "listing"))) {
        const first = group[0].marker;
        if (group.length === 1 || zoom >= TILES.maxZoom) {
          // Phóng to hết cỡ mà vẫn chung chỗ, ví dụ cùng một tòa nhà: xếp chồng lên cao để bấm được từng phòng.
          group.forEach(({ marker }, i) =>
            addPin(first, { label: marker.label, title: marker.title, ids: [marker.id], onClick: () => select(marker.id), lift: i * 34 }),
          );
        } else {
          const label = `${group.length} phòng`;
          addPin(first, { label, title: `${label}, bấm để phóng to`, ids: group.map(({ marker }) => marker.id), onClick: () => zoomTo(group.map(({ marker }) => marker)) });
        }
      }
    }
    const pixel = ({ latitude, longitude }: Point, zoom: number) => {
      const { x, y } = map.project([latitude, longitude], zoom);
      return { x, y };
    };
    function zoomTo(points: Point[]) {
      const area = L.latLngBounds(points.map(({ latitude, longitude }) => [latitude, longitude]));
      map.setView(area.getCenter(), Math.max(map.getZoom() + 1, map.getBoundsZoom(area, false, L.point(60, 60))));
    }

    draw();
    map.on("zoomend", draw);
    return () => {
      map.off("zoomend", draw);
      pins.remove();
      ring?.remove();
    };
  }, [loaded, markers, circle]);

  useEffect(() => {
    if (!loaded) return;
    // Chỉ đổi màu ghim, không vẽ lại, để bản đồ giữ nguyên vị trí đang xem.
    for (const pin of loaded.map.getPane("markerPane")?.querySelectorAll<HTMLElement>(".map-pin") ?? []) {
      pin.classList.toggle("map-pin-selected", pin.dataset.ids?.split(" ").includes(selectedId ?? "") ?? false);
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
