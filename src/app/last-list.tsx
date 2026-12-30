"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

const KEY = "danh-sach-gan-nhat";

/** Nhớ danh sách đang xem, gồm bộ lọc và số trang, trong tab hiện tại. */
export function RememberList({ href }: { href: string }) {
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, href);
    } catch {
      // Trình duyệt chặn lưu trữ: nút quay lại sẽ về danh sách đầy đủ.
    }
  }, [href]);
  return null;
}

function readLastList() {
  try {
    const href = sessionStorage.getItem(KEY);
    return href?.startsWith("/?") ? href : "/";
  } catch {
    return "/";
  }
}
const subscribe = () => () => {};

export function BackToList() {
  const href = useSyncExternalStore(subscribe, readLastList, () => "/");
  return <Link href={href} className="inline-flex min-h-11 items-center font-semibold text-ink hover:underline">← Danh sách phòng</Link>;
}
