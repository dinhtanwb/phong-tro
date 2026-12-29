import { expect, test, vi } from "vitest";
import type { RateLimiter } from "@/core/accounts/ports";
import type { ReportStore } from "@/core/listings/ports";
import { reportListing } from "@/core/listings/reports";

const an = { id: "an" };
const setup = (locked = false) => ({
  reports: { add: vi.fn<ReportStore["add"]>(async () => "sent") },
  limiter: { take: vi.fn<RateLimiter["take"]>(async () => (locked ? new Date(Date.now() + 60_000) : null)), clear: async () => {} },
});

test("người đã đăng nhập báo cáo được theo lý do có sẵn", async () => {
  const deps = setup();
  expect(await reportListing(deps, an, "tin", { reason: "scam" })).toBe("sent");
  expect(deps.reports.add).toHaveBeenCalledWith("an", "tin", { reason: "scam" });
  deps.reports.add.mockResolvedValueOnce("own_listing");
  expect(await reportListing(deps, an, "tin", { reason: "scam" })).toBe("own_listing");
});

test("khách, lý do lạ hoặc gửi quá nhiều thì không lưu", async () => {
  const deps = setup();
  expect(await reportListing(deps, null, "tin", { reason: "scam" })).toBe("sign_in");
  expect(await reportListing(deps, an, "tin", { reason: "la" })).toBe("reason_required");
  // Chọn thiếu lý do không tính là một lần gửi.
  expect(deps.limiter.take).not.toHaveBeenCalled();
  expect(deps.reports.add).not.toHaveBeenCalled();
  const locked = setup(true);
  expect(await reportListing(locked, an, "tin", { reason: "scam" })).toBe("too_many");
  expect(locked.reports.add).not.toHaveBeenCalled();
});
