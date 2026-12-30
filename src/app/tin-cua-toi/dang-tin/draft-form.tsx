"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { DraftValues } from "@/core/listings/draft";
import { draftErrors, type DraftErrors } from "@/core/listings/draft-errors";
import { findStreet } from "@/core/listings/streets";
import { saveDraftAction, type DraftState, type SaveRequest } from "./actions";
import { AddressSection } from "./address-section";
import { AmenitySection, type Choice } from "./amenity-section";
import { BasicSection } from "./basic-section";
import { ShownErrors } from "./error-texts";
import { FeeSection } from "./fee-section";
import { ErrorSummary, FormProgress } from "./form-progress";
import { formToDraft } from "./form-to-draft";
import { PhotoSection } from "./photo-section";
import { PriceSection } from "./price-section";
import { RulesSection } from "./rules-section";
import type { UploadedPhoto } from "./upload-photo";
import { useArea } from "./use-area";
import { useLeaveGuard } from "./use-leave-guard";
import { LockableButton } from "../../lockable-button";

const failureTexts = {
  not_editable: "Không tìm thấy tin này, hoặc tin không còn sửa được.",
  not_found: "Không tìm thấy bản nháp này, có thể bạn đã xóa nó.",
  too_many: "Bạn có quá nhiều bản nháp. Xóa bớt rồi lưu lại.",
  failed: "Chưa lưu được. Bạn thử lại sau ít phút.",
  not_ready: "Bạn cần xác nhận email và thêm số điện thoại ở trang Tài khoản trước.",
  incomplete: "Chưa lưu được vì còn chỗ thiếu hoặc sai. Bạn kiểm tra lại các ô.",
};

/** Các danh mục lấy từ máy chủ. */
export type DraftOptions = { wards: string[]; kitchens: Choice[]; amenities: Choice[] };

export function DraftForm({ id, values, photos = [], options, justSaved = false, startChecked = false, editAction, saveLabel }: {
  id: string | null; values: DraftValues; photos?: UploadedPhoto[]; options: DraftOptions; justSaved?: boolean;
  /** Vừa bấm "Xem trước và gửi" ở nháp mới: hiện lỗi ngay khi mở. */
  startChecked?: boolean;
  /** Có khi sửa tin đã gửi: không có bản nháp, chỉ lưu khi mọi ô đều đúng. */
  editAction?: (previous: DraftState, request: SaveRequest) => Promise<DraftState>;
  /** Chữ trên nút lưu khi có editAction. */
  saveLabel?: string;
}) {
  const [{ outcome }, save, isSaving] = useActionState<DraftState, SaveRequest>(editAction ?? saveDraftAction.bind(null, id), justSaved ? { outcome: "saved" } : {});
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [ward, setWard] = useState(values.ward);
  const area = useArea(ward);
  const [street, setStreet] = useState(values.street);
  const [isUploading, setIsUploading] = useState(false);
  const isWaiting = isSaving || isUploading;

  // Chỉ báo lỗi ở ô đã nhập xong, hoặc ở mọi ô sau khi bấm kiểm tra. Không báo khi chủ trọ chưa kịp gõ.
  const [current, setCurrent] = useState(values);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [checks, setChecks] = useState(startChecked ? 1 : 0);
  const errors = draftErrors(current, options.wards);
  const shown: DraftErrors = checks > 0 ? errors : Object.fromEntries(Object.entries(errors).filter(([field]) => touched.has(field)));
  const errorCount = Object.keys(errors).length;

  useEffect(() => {
    if (checks === 0) return;
    // Sai nhiều chỗ thì cho xem cả danh sách trước, sai một chỗ thì tới thẳng ô đó.
    if (summaryRef.current) {
      summaryRef.current.focus({ preventScroll: true });
      // Không trả về kết quả: Chrome mới trả về Promise, React sẽ gọi nhầm nó như hàm dọn dẹp.
      summaryRef.current.scrollIntoView({ block: "start" });
      return;
    }
    const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]');
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: "center" });
  }, [checks]);

  const isDirty = useRef(false);
  useLeaveGuard(isDirty);
  useEffect(() => {
    if (outcome && outcome !== "saved") isDirty.current = true;
  }, [outcome]);

  const read = (form: HTMLFormElement) => formToDraft(new FormData(form));
  // Trình duyệt điền lại form khi bấm Quay lại, hoặc chủ trọ chọn phường trước khi trang chạy xong: React không nhận được thay đổi đó.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!formRef.current) return;
      const shownNow = formToDraft(new FormData(formRef.current));
      setWard(shownNow.ward);
      setCurrent((previous) => ({ ...shownNow, images: previous.images }));
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const touch = (field: string) => setTouched((previous) => new Set(previous).add(field));

  const changeStreet = (next: string) => {
    setStreet(next);
    setCurrent((previous) => ({ ...previous, street: next.trim() }));
  };
  const changeWard = (next: string) => {
    setWard(next);
    // Đường đã chọn thuộc phường cũ. Tên tự nhập thì giữ lại.
    if (area.info && findStreet(area.info.streets, street)) changeStreet("");
  };

  // Tự gửi thay vì dùng thuộc tính action: React xóa trắng form sau mỗi action, chủ trọ sẽ mất chữ đang gõ.
  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const check = editAction !== undefined || submitter?.value === "kiem_tra";
    const next = read(event.currentTarget);
    setCurrent(next);
    if (check) setChecks((times) => times + 1);
    if (editAction && Object.keys(draftErrors(next, options.wards)).length > 0) return;
    isDirty.current = false;
    startTransition(() => save({ values: next, check }));
  };

  let status = "";
  if (!isSaving && outcome === "saved") {
    status = checks === 0 ? "Đã lưu nháp." : errorCount > 0 ? `Đã lưu nháp. Còn ${errorCount} chỗ cần sửa.` : "Đã lưu nháp. Thông tin đã đủ.";
  } else if (editAction && checks > 0 && errorCount > 0) status = `Chưa lưu. Còn ${errorCount} chỗ cần sửa.`;
  else if (!isSaving && outcome && outcome !== "saved") status = failureTexts[outcome === "not_found" && editAction ? "not_editable" : outcome];

  return (
    <ShownErrors value={shown}>
      <form
        ref={formRef} onSubmit={submit} noValidate className="mt-4 grid gap-8"
        onInput={(event) => { isDirty.current = true; setCurrent(read(event.currentTarget)); }}
        onBlur={(event) => {
          const { name, value } = event.target as EventTarget as HTMLInputElement;
          if (!name || !value) return;
          setCurrent(read(event.currentTarget));
          touch(name);
        }}
      >
        <FormProgress errors={errors} isChecked={checks > 0} />
        {checks > 0 && errorCount > 1 && <ErrorSummary ref={summaryRef} errors={errors} />}
        <BasicSection values={values} />
        <PhotoSection
          initial={photos} onBusy={setIsUploading}
          onChange={(images) => { isDirty.current = true; setCurrent((previous) => ({ ...previous, images })); touch("images"); }}
        />
        <PriceSection values={values} />
        <FeeSection values={values} />
        <AddressSection values={values} wards={options.wards} ward={ward} area={area} street={street} onWardChange={changeWard} onStreetChange={changeStreet} />
        <AmenitySection values={values} kitchens={options.kitchens} amenities={options.amenities} />
        <RulesSection values={values} />
        <div className="bottom-bar sticky bottom-0 z-10 -mx-4 border-t border-line bg-white px-4 py-3">
          <p role="status" className={`mb-2 text-sm font-medium empty:hidden ${outcome === "saved" ? "text-brand" : "text-red-700"}`}>{status}</p>
          {editAction ? (
            <LockableButton isLocked={isWaiting} className="h-12 w-full rounded-lg bg-brand px-3 font-semibold text-white aria-disabled:opacity-60">
              {isSaving ? "Đang lưu…" : isUploading ? "Đang tải ảnh…" : saveLabel}
            </LockableButton>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <LockableButton isLocked={isWaiting} className="h-12 rounded-lg border border-ink bg-white px-3 font-semibold text-ink hover:bg-paper aria-disabled:opacity-60">
                {isSaving ? "Đang lưu…" : isUploading ? "Đang tải ảnh…" : "Lưu nháp"}
              </LockableButton>
              <LockableButton isLocked={isWaiting} value="kiem_tra" className="h-12 rounded-lg bg-brand px-3 font-semibold text-white aria-disabled:opacity-60">Xem trước và gửi</LockableButton>
            </div>
          )}
        </div>
      </form>
    </ShownErrors>
  );
}
