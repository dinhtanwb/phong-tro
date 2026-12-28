import "server-only";
import { getContainer } from "@/server/container";
import type { DraftOptions } from "./draft-form";

export async function getDraftOptions(): Promise<DraftOptions> {
  const { wards } = getContainer();
  return { wards: wards.wardNames().toSorted((a, b) => a.localeCompare(b, "vi", { numeric: true })) };
}
