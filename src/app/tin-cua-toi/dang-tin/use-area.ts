"use client";

import { useEffect, useState } from "react";
import type { AreaInfo } from "@/core/listings/area-info";

/** `info` là null khi đang tải hoặc tải lỗi. */
export type Area = { info: AreaInfo | null; isFailed: boolean };

/** Tải thông tin của phường đang chọn. Tải lỗi thì chủ trọ vẫn tự gõ tên đường được. */
export function useArea(ward: string): Area {
  const [loaded, setLoaded] = useState<{ ward: string; info: AreaInfo | null } | null>(null);
  useEffect(() => {
    if (!ward) return;
    const controller = new AbortController();
    // no-cache: bỏ qua cả danh sách cũ mà trình duyệt đã lưu từ bản trước.
    fetch(`/api/khu-vuc?ten=${encodeURIComponent(ward)}`, { signal: controller.signal, cache: "no-cache" })
      .then(async (response) => setLoaded({ ward, info: response.ok ? await response.json() : null }))
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ ward, info: null });
      });
    return () => controller.abort();
  }, [ward]);
  // Thông tin của phường cũ không được hiện cho phường mới.
  const info = loaded?.ward === ward ? loaded.info : null;
  return { info, isFailed: loaded?.ward === ward && info === null };
}
