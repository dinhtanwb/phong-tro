"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Point } from "@/core/geo";
import { TILES } from "../../../map/tiles";
import { ZOOM_TEXT } from "../../../map/zoom-text";

/** Chợ Bến Thành, dùng khi chưa chọn phường. */
const DEFAULT_CENTER: Point = { latitude: 10.7725, longitude: 106.698 };

/** Bản đồ để đặt một ghim: bấm vào bản đồ, kéo ghim, hoặc bấm nút (dùng được bằng bàn phím). */
export function MapPicker({ point, center, onPick }: { point: Point | null; center: Point | null; onPick: (point: Point) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);
  const [message, setMessage] = useState("");
  const pick = useEffectEvent(({ lat, lng }: Leaflet.LatLng) => onPick({ latitude: lat, longitude: lng }));
  const getStart = useEffectEvent(() => ({ start: point ?? center ?? DEFAULT_CENTER, zoom: point ? 17 : center ? 15 : 12 }));

  useEffect(() => {
    let map: Leaflet.Map | undefined;
    let cancelled = false;
    // Leaflet cần có window nên chỉ nạp trên trình duyệt.
    import("leaflet")
      .then((L) => {
        if (cancelled || !container.current) return;
        const { start, zoom } = getStart();
        map = L.map(container.current, { zoomControl: false, scrollWheelZoom: false }).setView([start.latitude, start.longitude], zoom);
        L.control.zoom(ZOOM_TEXT).addTo(map);
        L.tileLayer(TILES.url, { attribution: TILES.attribution, maxZoom: TILES.maxZoom }).addTo(map);
        map.on("click", (event) => pick(event.latlng));
        setLoaded({ L, map });
      })
      .catch(() => setMessage("Không tải được bản đồ. Bạn tải lại trang rồi thử lại."));
    return () => {
      cancelled = true;
      setLoaded(null);
      map?.remove();
    };
  }, []);

  // Đổi phường thì đưa bản đồ tới đó, trừ khi đã có ghim.
  const hasPoint = point !== null;
  useEffect(() => {
    if (loaded && center && !hasPoint) loaded.map.setView([center.latitude, center.longitude], 15);
  }, [loaded, center, hasPoint]);

  const { latitude, longitude } = point ?? {};
  useEffect(() => {
    if (!loaded || latitude === undefined || longitude === undefined) return;
    const { L, map } = loaded;
    const element = document.createElement("span");
    element.className = "map-pin map-pin-place";
    element.textContent = "Phòng ở đây";
    const icon = L.divIcon({ className: "", html: element, iconSize: [0, 0] });
    const marker = L.marker([latitude, longitude], { icon, draggable: true, keyboard: false }).addTo(map);
    marker.on("dragend", () => pick(marker.getLatLng()));
    return () => {
      marker.remove();
    };
  }, [loaded, latitude, longitude]);

  function locateMe() {
    if (!navigator.geolocation) return setMessage("Trình duyệt này không hỗ trợ định vị.");
    setMessage("Đang tìm vị trí của bạn…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setMessage("");
        onPick({ latitude: coords.latitude, longitude: coords.longitude });
        loaded?.map.setView([coords.latitude, coords.longitude], 17);
      },
      () => setMessage("Không lấy được vị trí. Bạn bấm vào bản đồ để đặt ghim."),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  const buttonStyle = "min-h-12 cursor-pointer rounded-lg border border-ink bg-white px-4 font-semibold text-ink hover:bg-paper disabled:opacity-60";
  return (
    <div className="group grid gap-3">
      <div className="relative isolate h-80 overflow-hidden rounded-2xl sm:h-[28rem] border border-line bg-line">
        <div ref={container} role="region" aria-label="Bản đồ chọn vị trí phòng" className="size-full" />
        {/* Dấu giữa bản đồ, chỉ hiện khi dùng bàn phím, để biết ghim sẽ đặt ở đâu. */}
        <span aria-hidden className="pointer-events-none absolute inset-0 z-[1000] hidden place-items-center text-4xl leading-none font-bold text-ink group-has-[:focus-visible]:grid">+</span>
      </div>
      <p className="hidden text-sm text-muted group-has-[:focus-visible]:block">Dùng phím mũi tên để di chuyển bản đồ, phím + và − để phóng to, thu nhỏ, rồi bấm “Đặt ghim giữa bản đồ”.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!loaded} onClick={() => loaded && pickCenter(loaded.map, onPick)} className={buttonStyle}>Đặt ghim giữa bản đồ</button>
        <button type="button" disabled={!loaded} onClick={locateMe} className={buttonStyle}>Tôi đang ở phòng</button>
      </div>
      <p role="status" className="text-sm font-medium empty:hidden">{message}</p>
    </div>
  );
}

function pickCenter(map: Leaflet.Map, onPick: (point: Point) => void) {
  const { lat, lng } = map.getCenter();
  onPick({ latitude: lat, longitude: lng });
}
