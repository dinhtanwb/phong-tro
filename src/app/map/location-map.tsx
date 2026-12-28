"use client";

import { useMemo } from "react";
import type { Point } from "@/core/geo";
import { MapView, type MapMarker } from "./map-view";

export function LocationMap({ title, latitude, longitude }: Point & { title: string }) {
  const markers = useMemo<MapMarker[]>(
    () => [{ id: "phong", kind: "place", label: "Phòng ở đây", title, latitude, longitude }],
    [title, latitude, longitude],
  );
  return <MapView embedded label="Bản đồ vị trí phòng" markers={markers} className="h-72 sm:h-96" />;
}
