"use client";

import { useEffect, useSyncExternalStore } from "react";

// Mã các tin đã lưu, dùng chung cho mọi nút trên trang. Dữ liệu gốc nằm ở máy chủ, đây chỉ là bản để hiển thị.
const NONE: readonly string[] = [];
let saved = NONE;
const listeners = new Set<() => void>();

function set(ids: readonly string[]) {
  saved = ids;
  listeners.forEach((notify) => notify());
}

export const markSaved = (id: string, isSaved: boolean) => set(isSaved ? [id, ...saved.filter((other) => other !== id)] : saved.filter((other) => other !== id));

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => void listeners.delete(onChange);
}

export const useIsSaved = (id: string) => useSyncExternalStore(subscribe, () => saved.includes(id), () => false);

/** Nhận danh sách từ máy chủ mỗi khi khung trang được dựng lại, ví dụ sau khi đăng nhập hoặc đăng xuất. */
export function SyncSaved({ ids }: { ids: readonly string[] }) {
  useEffect(() => set(ids), [ids]);
  return null;
}
