"use client";

import { useState } from "react";
import type { Point } from "@/core/geo";
import { draftPoint, type DraftValues } from "@/core/listings/draft";
import { useErrorText } from "./error-texts";
import { Section } from "./fields";
import { MapPicker } from "./map-picker";

/** 6 chữ số thập phân là chính xác tới khoảng 10 cm. */
const format = (degrees: number | undefined) => degrees?.toFixed(6) ?? "";

export function LocationSection({ values, center, onChange }: { values: DraftValues; center: Point | null; onChange: (location: Pick<DraftValues, "latitude" | "longitude">) => void }) {
  const [point, setPoint] = useState(() => draftPoint(values));
  const error = useErrorText("location");
  return (
    <Section title="Vị trí trên bản đồ">
      <p className="text-sm text-muted">Bấm vào bản đồ để đặt ghim đúng chỗ phòng trọ, kéo ghim để chỉnh lại.</p>
      <input type="hidden" name="latitude" value={format(point?.latitude)} />
      <input type="hidden" name="longitude" value={format(point?.longitude)} />
      <MapPicker point={point} center={center} onPick={(next) => { setPoint(next); onChange({ latitude: format(next.latitude), longitude: format(next.longitude) }); }} />
      {error && <p tabIndex={-1} data-invalid="true" className="text-sm font-medium text-red-700">{error}</p>}
    </Section>
  );
}
