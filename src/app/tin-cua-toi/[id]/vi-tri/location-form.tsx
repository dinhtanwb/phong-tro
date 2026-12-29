"use client";

import { useActionState, useState } from "react";
import type { Point } from "@/core/geo";
import { FormError, SubmitButton } from "../../../form-parts";
import { setLocationAction } from "./actions";
import { MapPicker } from "./map-picker";

export function LocationForm({ id, initial, center }: { id: string; initial: Point | null; center: Point | null }) {
  const [point, setPoint] = useState(initial);
  const [error, save, isPending] = useActionState(() => (point ? setLocationAction(id, point) : "Bạn chưa đặt ghim."), "");
  return (
    <form action={save} className="mt-5 grid gap-4">
      <MapPicker point={point} center={center} onPick={setPoint} />
      <p className="text-sm text-muted">{point ? "Kéo ghim hoặc bấm chỗ khác trên bản đồ để chỉnh lại." : "Chưa đặt ghim."}</p>
      {error && <FormError>{error}</FormError>}
      <SubmitButton isPending={isPending} pendingText="Đang lưu…">Lưu vị trí</SubmitButton>
    </form>
  );
}
