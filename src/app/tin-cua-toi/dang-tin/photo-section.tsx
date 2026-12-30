"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { MAX_IMAGES, MIN_IMAGES } from "@/core/listings/images";
import { useErrorText } from "./error-texts";
import { Section } from "./fields";
import { PHOTO_BUTTON_ID } from "./form-sections";
import { moveItem } from "./move-item";
import { photoErrorTexts, uploadPhoto, type PhotoError, type UploadedPhoto } from "./upload-photo";
import { LockableButton } from "../../lockable-button";

type Photo = { id: string; url: string } & ({ status: "done"; key: string } | { status: "uploading" } | { status: "failed"; file: File; error: PhotoError });

const ACCEPT = "image/jpeg,image/png,image/webp";

export function PhotoSection({ initial, onChange, onBusy }: {
  initial: UploadedPhoto[]; onChange: (keys: string[]) => void; onBusy: (isBusy: boolean) => void;
}) {
  const [photos, setPhotos] = useState<Photo[]>(() => initial.map(({ key, url }) => ({ id: key, url, key, status: "done" })));
  const [notice, setNotice] = useState("");
  const error = useErrorText("images");
  const input = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  const keys = photos.flatMap((photo) => (photo.status === "done" ? [photo.key] : [])).join(" ");
  const done = photos.filter(({ status }) => status === "done").length;
  const isBusy = photos.some(({ status }) => status === "uploading");
  const savedKeys = useRef(keys);
  const reportKeys = useEffectEvent(() => onChange(keys ? keys.split(" ") : []));
  const reportBusy = useEffectEvent(() => onBusy(isBusy));
  useEffect(() => {
    if (savedKeys.current === keys) return;
    savedKeys.current = keys;
    reportKeys();
  }, [keys]);
  useEffect(() => reportBusy(), [isBusy]);

  const replace = (id: string, next: Photo) => setPhotos((all) => all.map((photo) => (photo.id === id ? next : photo)));

  function move(from: number, to: number) {
    setPhotos((all) => moveItem(all, from, to));
    setNotice(to === 0 ? `Ảnh ${from + 1} đã thành ảnh bìa.` : `Đã chuyển ảnh ${from + 1} sang vị trí ${to + 1}.`);
  }

  function remove(photo: Photo, position: number) {
    if (!window.confirm(`Xóa ảnh ${position}?`)) return;
    if (photo.url.startsWith("blob:")) URL.revokeObjectURL(photo.url);
    setPhotos((all) => all.filter(({ id }) => id !== photo.id));
    setNotice(`Đã xóa ảnh ${position}.`);
    // Nút vừa bấm đã biến mất, nên đưa con trỏ về chỗ gần nhất cho người dùng bàn phím.
    addButton.current?.focus({ preventScroll: true });
  }

  async function upload(id: string, url: string, file: File) {
    const result = await uploadPhoto(file);
    if ("error" in result) return replace(id, { id, url, status: "failed", file, error: result.error });
    replace(id, { id, url, status: "done", key: result.key });
  }

  async function add(files: File[]) {
    const accepted = files.slice(0, MAX_IMAGES - photos.length);
    setNotice(accepted.length < files.length ? `Mỗi tin có tối đa ${MAX_IMAGES} ảnh, nên một số ảnh không được thêm.` : "");
    const added = accepted.map((file) => ({ id: crypto.randomUUID(), url: URL.createObjectURL(file), file }));
    setPhotos((all) => [...all, ...added.map(({ id, url }) => ({ id, url, status: "uploading" as const }))]);
    // Tải lần lượt: mạng di động yếu mà tải cùng lúc nhiều ảnh thì dễ lỗi hết.
    for (const { id, url, file } of added) await upload(id, url, file);
  }

  function retry(photo: Photo & { status: "failed" }) {
    replace(photo.id, { id: photo.id, url: photo.url, status: "uploading" });
    void upload(photo.id, photo.url, photo.file);
  }

  return (
    <Section id="phan-anh" title="Ảnh phòng">
      <p className="text-sm text-muted">Cần ít nhất {MIN_IMAGES} ảnh, tối đa {MAX_IMAGES} ảnh. Ảnh đầu tiên là ảnh bìa.</p>
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo, i) => (
            <li key={photo.id} className="overflow-hidden rounded-lg border border-line bg-white">
              <div className="relative aspect-4/3 bg-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={`Ảnh ${i + 1}`} className={`size-full object-cover ${photo.status === "done" ? "" : "opacity-40"}`} />
                {i === 0 && <span className="absolute left-2 top-2 rounded bg-ink px-2 py-0.5 text-xs font-medium text-white">Ảnh bìa</span>}
                {photo.status === "uploading" && <span className="absolute inset-0 grid place-items-center text-sm font-medium">Đang tải…</span>}
              </div>
              {photo.status === "done" && <input type="hidden" name="images" value={photo.key} />}
              {photo.status !== "uploading" && (
                <div className="grid grid-cols-2">
                  <ToolButton label={`Chuyển ảnh ${i + 1} lên trước`} disabled={i === 0} onClick={() => move(i, i - 1)}>←</ToolButton>
                  <ToolButton label={`Chuyển ảnh ${i + 1} ra sau`} disabled={i === photos.length - 1} onClick={() => move(i, i + 1)}>→</ToolButton>
                  {i > 0 && <ToolButton label={`Làm bìa bằng ảnh ${i + 1}`} onClick={() => move(i, 0)}>Làm bìa</ToolButton>}
                  <ToolButton danger wide={i === 0} label={`Xóa ảnh ${i + 1}`} onClick={() => remove(photo, i + 1)}>Xóa</ToolButton>
                </div>
              )}
              {photo.status === "failed" && (
                <div className="p-2 text-sm">
                  <p role="alert" className="font-medium text-red-700">{photoErrorTexts[photo.error]}</p>
                  <button type="button" onClick={() => retry(photo)} className="min-h-12 cursor-pointer font-medium text-brand underline">Thử lại</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <div>
        <input
          ref={input} id="chon-anh" type="file" accept={ACCEPT} multiple className="sr-only" tabIndex={-1} aria-hidden="true"
          onChange={({ target }) => {
            const files = [...(target.files ?? [])];
            // Để chọn lại đúng tệp vừa chọn vẫn được.
            target.value = "";
            void add(files);
          }}
        />
        <LockableButton
          ref={addButton} id={PHOTO_BUTTON_ID} type="button" isLocked={photos.length >= MAX_IMAGES} onClick={() => input.current?.click()}
          data-invalid={error !== undefined} aria-describedby={error ? "anh-ghi-chu" : undefined}
          className={`w-full cursor-pointer rounded-lg border bg-white px-4 font-medium aria-disabled:opacity-60 ${photos.length === 0 ? "min-h-28 border-dashed" : "min-h-12"} ${error ? "border-red-700 text-red-700" : "border-brand text-brand"}`}
        >
          {photos.length === 0 ? "Chọn ảnh phòng" : "Thêm ảnh"}
        </LockableButton>
        {!error && done > 0 && done < MIN_IMAGES && <p className="mt-1 text-sm text-muted">Đã có {done} ảnh, cần thêm {MIN_IMAGES - done} ảnh nữa.</p>}
        {error && <p id="anh-ghi-chu" className="mt-1 text-sm font-medium text-red-700">{error}</p>}
      </div>
      <p role="status" className="text-sm font-medium empty:hidden">{notice}</p>
    </Section>
  );
}

function ToolButton({ label, disabled, danger, wide, onClick, children }: { label: string; disabled?: boolean; danger?: boolean; wide?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <LockableButton type="button" aria-label={label} title={label} isLocked={disabled ?? false} onClick={onClick} className={`min-h-12 cursor-pointer text-sm font-medium hover:bg-paper aria-disabled:opacity-30 ${wide ? "col-span-2" : ""} ${danger ? "text-red-700" : "text-brand"}`}>
      {children}
    </LockableButton>
  );
}
