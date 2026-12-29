"use client";

import { useEffect, useSyncExternalStore } from "react";

// Mã các tin đã lưu, dùng chung cho mọi nút trên trang. Dữ liệu gốc nằm ở máy chủ, đây chỉ là bản để hiển thị.
const NONE: readonly string[] = [];
let saved = NONE;
/** Các tin có ghi chú riêng, để hỏi lại trước khi bỏ lưu. */
let noted = NONE;
const listeners = new Set<() => void>();

function set(ids: readonly string[]) {
  saved = ids;
  listeners.forEach((notify) => notify());
}

export function markSaved(id: string, isSaved: boolean) {
  const others = saved.filter((other) => other !== id);
  // Bỏ lưu là mất ghi chú, lưu lại thì bắt đầu với ghi chú trống.
  noted = noted.filter((other) => other !== id);
  set(isSaved ? [id, ...others] : others);
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => void listeners.delete(onChange);
}

export const useIsSaved = (id: string) => useSyncExternalStore(subscribe, () => saved.includes(id), () => false);

export const hasNote = (id: string) => noted.includes(id);

/** Nhận danh sách từ máy chủ mỗi khi khung trang được dựng lại, ví dụ sau khi đăng nhập hoặc đăng xuất. */
export function SyncSaved({ ids, noted: withNote }: { ids: readonly string[]; noted: readonly string[] }) {
  useEffect(() => {
    noted = withNote;
    set(ids);
  }, [ids, withNote]);
  return null;
}
