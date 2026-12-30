import "server-only";
import { newImageKey } from "@/core/listings/images";
import type { HealthProbe } from "@/core/ops/health";
import { databaseProbes, getImageStorage, getMailer } from "./container";
import { publicUrl } from "./links";

/** Thiếu các phần này thì không tìm hay xem phòng được. */
export const coreProbes = databaseProbes;

export const allProbes = [
  ...coreProbes,
  { name: "email", run: () => getMailer().check() },
  // Xóa một ảnh không có thật: thử được cả kết nối, khóa truy cập và quyền ghi mà không đụng tới ảnh nào.
  { name: "images", run: () => getImageStorage().remove(newImageKey("00000000-0000-4000-8000-000000000000", "image/jpeg")) },
  { name: "address", run: () => publicUrl("/") },
] as const satisfies readonly HealthProbe[];
