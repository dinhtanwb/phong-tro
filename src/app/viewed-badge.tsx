"use client";

import { useViewed } from "./viewed";

export function ViewedBadge({ id }: { id: string }) {
  if (!useViewed().includes(id)) return null;
  return <span className="rounded-full bg-ink/80 px-3 py-1 text-xs font-semibold text-white">Đã xem</span>;
}
