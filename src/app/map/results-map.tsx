"use client";

import { useMemo } from "react";
import type { ListingCardData } from "@/core/listings/listing-card-data";
import type { University } from "@/core/listings/types";
import { formatMillion } from "../labels";
import { MapView, type MapMarker } from "./map-view";

export function ResultsMap({ items, university, radiusKm }: {
  items: ListingCardData[]; university: University | undefined; radiusKm: number;
}) {
  const markers = useMemo(() => {
    const result: MapMarker[] = items.map(({ id, title, latitude, longitude, monthlyRent }) => ({
      id, title, latitude, longitude, label: formatMillion(monthlyRent), kind: "listing",
    }));
    if (university) {
      const { code, name, latitude, longitude } = university;
      result.push({ id: code, title: name, label: name, latitude, longitude, kind: "place" });
    }
    return result;
  }, [items, university]);
  const circle = useMemo(
    () => (university ? { latitude: university.latitude, longitude: university.longitude, radiusKm } : undefined),
    [university, radiusKm],
  );

  return <MapView label="Bản đồ kết quả" markers={markers} circle={circle} className="mt-5 h-[65dvh] min-h-80" />;
}
