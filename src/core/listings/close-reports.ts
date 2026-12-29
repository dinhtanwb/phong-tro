import { checkAccess } from "../accounts/access";
import type { CurrentUser } from "../accounts/ports";
import { cleanText } from "./draft";
import type { ReportStore } from "./ports";

/** Kết quả khi đóng báo cáo: tin có vi phạm và đã xử lý, hoặc không thấy vi phạm. */
export const REPORT_OUTCOMES = ["resolved", "dismissed"] as const;
export type ReportOutcome = (typeof REPORT_OUTCOMES)[number];

export const MAX_REPORT_NOTE_LENGTH = 500;

export type CloseReportsResult = "closed" | "outcome_required" | "not_found" | "sign_in" | "wrong_role";

/** Đóng đúng các báo cáo admin đã đọc (`ids`), nên báo cáo vừa gửi thêm vẫn còn chờ. "not_found" khi tất cả đã được đóng trước đó. */
export async function closeReports(
  reports: Pick<ReportStore, "close">,
  actor: Pick<CurrentUser, "id" | "role"> | null,
  ids: string[],
  input: { outcome: string; note: string },
): Promise<CloseReportsResult> {
  const access = checkAccess(actor, ["admin"]);
  if (!actor || access !== "ok") return access === "wrong_role" ? "wrong_role" : "sign_in";
  const outcome = REPORT_OUTCOMES.find((value) => value === input.outcome);
  if (!outcome) return "outcome_required";
  return (await reports.close(actor.id, ids, outcome, cleanText(input.note, MAX_REPORT_NOTE_LENGTH))) > 0 ? "closed" : "not_found";
}
