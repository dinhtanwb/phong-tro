"use client";

import { useEffect, useState } from "react";
import type { AreaInfo } from "@/core/listings/area-info";

/** Tải gợi ý cho phường đang chọn. Tải lỗi thì thôi: chủ trọ vẫn tự gõ tên đường được. */
export function useArea(ward: string): AreaInfo | null {
  const [loaded, setLoaded] = useState<{ ward: string; info: AreaInfo } | null>(null);
  useEffect(() => {
    if (!ward) return;
    const controller = new AbortController();
    fetch(`/api/khu-vuc?ten=${encodeURIComponent(ward)}`, { signal: controller.signal })
      .then(async (response) => {
        if (response.ok) setLoaded({ ward, info: await response.json() });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [ward]);
  // Gợi ý của phường cũ không được hiện cho phường mới.
  return loaded?.ward === ward ? loaded.info : null;
}
