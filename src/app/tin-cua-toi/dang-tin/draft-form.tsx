"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { DraftValues } from "@/core/listings/draft";
import { saveDraftAction, type DraftState } from "./actions";
import { AddressSection } from "./address-section";
import { AmenitySection, type Choice } from "./amenity-section";
import { BasicSection } from "./basic-section";
import { FeeSection } from "./fee-section";
import { formToDraft } from "./form-to-draft";
import { LocationSection } from "./location-section";
import { PriceSection } from "./price-section";
import { RulesSection } from "./rules-section";
import { useArea } from "./use-area";

const outcomeTexts: Record<NonNullable<DraftState["outcome"]>, string> = {
  saved: "Đã lưu nháp.",
  not_found: "Không tìm thấy bản nháp này, có thể bạn đã xóa nó.",
  too_many: "Bạn có quá nhiều bản nháp. Xóa bớt rồi lưu lại.",
  failed: "Chưa lưu được. Bạn thử lại sau ít phút.",
};

/** Các danh mục lấy từ máy chủ. */
export type DraftOptions = { wards: string[]; kitchens: Choice[]; amenities: Choice[] };

export function DraftForm({ id, values, options, justSaved = false }: {
  id: string | null; values: DraftValues; options: DraftOptions; justSaved?: boolean;
}) {
  const [{ outcome }, save, isSaving] = useActionState<DraftState, DraftValues>(saveDraftAction.bind(null, id), justSaved ? { outcome: "saved" } : {});

  const [ward, setWard] = useState(values.ward);
  const area = useArea(ward);

  // Có thay đổi chưa lưu thì trình duyệt hỏi lại trước khi đóng hoặc tải lại trang.
  const isDirty = useRef(false);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (isDirty.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  useEffect(() => {
    if (outcome && outcome !== "saved") isDirty.current = true;
  }, [outcome]);

  // Tự gửi thay vì dùng thuộc tính action: React xóa trắng form sau mỗi action, chủ trọ sẽ mất chữ đang gõ.
  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const current = formToDraft(new FormData(event.currentTarget));
    isDirty.current = false;
    startTransition(() => save(current));
  };

  return (
    <form onSubmit={submit} onInput={() => { isDirty.current = true; }} noValidate className="mt-6 grid gap-8">
      <BasicSection values={values} />
      <PriceSection values={values} />
      <FeeSection values={values} />
      <AddressSection values={values} wards={options.wards} streets={area?.streets ?? []} onWardChange={setWard} />
      <LocationSection values={values} center={area?.center ?? null} onChange={() => { isDirty.current = true; }} />
      <AmenitySection values={values} kitchens={options.kitchens} amenities={options.amenities} />
      <RulesSection values={values} />
      <div className="sticky bottom-0 -mx-4 border-t border-line bg-paper px-4 py-3">
        <p role="status" className={`mb-2 text-sm font-medium empty:hidden ${outcome === "saved" ? "text-brand" : "text-red-700"}`}>
          {!isSaving && outcome && outcomeTexts[outcome]}
        </p>
        <button disabled={isSaving} className="h-12 w-full rounded-lg bg-brand px-5 font-semibold text-white disabled:opacity-60">
          {isSaving ? "Đang lưu…" : "Lưu nháp"}
        </button>
      </div>
    </form>
  );
}
