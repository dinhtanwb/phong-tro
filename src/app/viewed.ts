"use client";

import { useMemo, useSyncExternalStore } from "react";

// Chỉ lưu mã phòng trên máy người dùng. Giá và trạng thái luôn lấy mới từ máy chủ.
const KEY = "phong-da-xem";
const CHANGED = "phong-da-xem-thay-doi";
const MAX = 100;

export function parseViewed(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(value) ? value.filter((id) => typeof id === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/** Phòng vừa xem lên đầu, không lặp lại. */
export const addViewed = (ids: string[], id: string) => [id, ...ids.filter((other) => other !== id)].slice(0, MAX);

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function write(ids: string[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event(CHANGED));
    return true;
  } catch {
    // Trình duyệt chặn lưu trữ: bỏ qua, chỉ mất phần lịch sử xem.
    return false;
  }
}

/** Trả về true nếu máy này mới xem phòng lần đầu. Không lưu được thì coi như đã xem, để không đếm lặp mãi. */
export function recordViewed(id: string): boolean {
  const before = parseViewed(read());
  return write(addViewed(before, id)) && !before.includes(id);
}
export const clearViewed = () => void write([]);

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

export function useViewed(): string[] {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => parseViewed(raw), [raw]);
}
