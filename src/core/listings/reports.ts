import type { CurrentUser, RateLimiter } from "../accounts/ports";
import { takeAttempt, type RateRule } from "../accounts/rate-limit";
import type { ReportStore } from "./ports";

export const REPORT_REASONS = ["wrong_price", "already_rented", "fake_photos", "scam", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Chặn một người gửi hàng loạt báo cáo để phá. */
const REPORT_RULE: RateRule = { max: 10, minutes: 60 };

export type ReportResult = "sent" | "reason_required" | "own_listing" | "not_found" | "too_many" | "sign_in";

/** Phải đăng nhập, để hạn chế báo cáo giả và báo lại được kết quả. Chỉ báo cáo được tin thật đang hiển thị của người khác. */
export async function reportListing(
  { reports, limiter }: { reports: Pick<ReportStore, "add">; limiter: RateLimiter },
  actor: Pick<CurrentUser, "id"> | null,
  id: string,
  input: { reason: string },
): Promise<ReportResult> {
  if (!actor) return "sign_in";
  const reason = REPORT_REASONS.find((value) => value === input.reason);
  if (!reason) return "reason_required";
  if ((await takeAttempt(limiter, `bao-cao:${actor.id}`, REPORT_RULE)) > 0) return "too_many";
  return reports.add(actor.id, id, { reason });
}
