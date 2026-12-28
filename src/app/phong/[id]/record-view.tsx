"use client";

import { useEffect } from "react";
import { recordViewed } from "../../viewed";

export function RecordView({ id }: { id: string }) {
  useEffect(() => recordViewed(id), [id]);
  return null;
}
