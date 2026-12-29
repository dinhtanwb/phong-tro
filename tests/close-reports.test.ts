import { expect, test, vi } from "vitest";
import { closeReports, MAX_REPORT_NOTE_LENGTH } from "@/core/listings/close-reports";
import type { ReportStore } from "@/core/listings/ports";

const admin = { id: "ad", role: "admin" as const };
const fake = (closed = 2) => ({ close: vi.fn<ReportStore["close"]>(async () => closed) });

test("admin đóng báo cáo kèm kết quả, ghi chú được dọn gọn", async () => {
  const reports = fake();
  expect(await closeReports(reports, admin, ["1", "2"], { outcome: "resolved", note: "  Đã ẩn tin.\r\n" })).toBe("closed");
  expect(reports.close).toHaveBeenCalledWith("ad", ["1", "2"], "resolved", "Đã ẩn tin.");
  await closeReports(reports, admin, ["1"], { outcome: "dismissed", note: "a".repeat(MAX_REPORT_NOTE_LENGTH + 1) });
  expect(reports.close).toHaveBeenLastCalledWith("ad", ["1"], "dismissed", "a".repeat(MAX_REPORT_NOTE_LENGTH));
  expect(await closeReports(fake(0), admin, ["1"], { outcome: "resolved", note: "" })).toBe("not_found");
});

test.each(["", "open", "la"])("phải chọn kết quả, không nhận %j", async (outcome) => {
  const reports = fake();
  expect(await closeReports(reports, admin, ["1"], { outcome, note: "" })).toBe("outcome_required");
  expect(reports.close).not.toHaveBeenCalled();
});

test.each([[null, "sign_in"], [{ id: "x", role: "renter" as const }, "wrong_role"], [{ id: "x", role: "landlord" as const }, "wrong_role"]])("người khác không đóng được %#", async (actor, result) => {
  const reports = fake();
  expect(await closeReports(reports, actor, ["1"], { outcome: "resolved", note: "" })).toBe(result);
  expect(reports.close).not.toHaveBeenCalled();
});
