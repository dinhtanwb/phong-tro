import type { CurrentUser, RateLimiter } from "../accounts/ports";
import { takeAttempt, type RateRule } from "../accounts/rate-limit";
import { cleanText } from "./draft";
import type { ReportStore } from "./ports";
import type { ListingStatus } from "./types";

export const REPORT_REASONS = ["wrong_price", "already_rented", "fake_photos", "scam", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_STATUSES = ["open", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Báo cáo nhìn từ phía người gửi. */
export type SentReport = {
  id: string;
  /** null nếu tin không còn hiển thị hoặc đã bị xóa. */
  listingId: string | null;
  /** Tiêu đề lúc báo cáo. */
  listingTitle: string;
  reason: ReportReason; details: string; status: ReportStatus; createdAt: Date;
  /** Ghi chú của admin khi đóng báo cáo, trống nếu không ghi. */
  note: string;
};

/** Báo cáo nhìn từ phía admin. */
export type ReceivedReport = Omit<SentReport, "listingId"> & {
  /** Hai trường này null nếu tin đã bị xóa. Khác với SentReport, tin đang ẩn vẫn có. */
  listingId: string | null;
  listingStatus: ListingStatus | null;
  landlordName: string | null;
  /** null nếu người gửi đã xóa tài khoản. */
  reporterName: string | null;
  /** Admin đã đóng báo cáo. null nếu đang chờ, hoặc tài khoản admin đó đã bị xóa. */
  handlerName: string | null;
  handledAt: Date | null;
};

export const MAX_REPORT_DETAILS_LENGTH = 1000;

/** Chặn một người gửi hàng loạt báo cáo để phá. */
const REPORT_RULE: RateRule = { max: 10, minutes: 60 };

export type ReportResult = "sent" | "reason_required" | "details_required" | "own_listing" | "duplicate" | "not_found" | "too_many" | "sign_in";

/** Phải đăng nhập, để hạn chế báo cáo giả và báo lại được kết quả. Chỉ báo cáo được tin thật đang hiển thị của người khác. */
export async function reportListing(
  { reports, limiter }: { reports: Pick<ReportStore, "add">; limiter: RateLimiter },
  actor: Pick<CurrentUser, "id"> | null,
  id: string,
  input: { reason: string; details: string },
): Promise<ReportResult> {
  if (!actor) return "sign_in";
  const reason = REPORT_REASONS.find((value) => value === input.reason);
  if (!reason) return "reason_required";
  const details = cleanText(input.details, MAX_REPORT_DETAILS_LENGTH);
  // "Lý do khác" mà không nói rõ thì admin không biết phải kiểm tra gì.
  if (reason === "other" && !details) return "details_required";
  if ((await takeAttempt(limiter, `bao-cao:${actor.id}`, REPORT_RULE)) > 0) return "too_many";
  return reports.add(actor.id, id, { reason, details });
}
