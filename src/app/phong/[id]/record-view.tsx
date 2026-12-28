"use client";

import { useEffect } from "react";
import { recordViewed } from "../../viewed";

export function RecordView({ id }: { id: string }) {
  useEffect(() => {
    // Mỗi máy chỉ tính một lượt cho mỗi phòng, để tải lại trang không làm số tăng ảo.
    if (recordViewed(id)) fetch(`/api/luot-xem?id=${encodeURIComponent(id)}`, { method: "POST", keepalive: true }).catch(() => {});
  }, [id]);
  return null;
}
