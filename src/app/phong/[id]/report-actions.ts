"use server";

import { reportListing, type ReportResult } from "@/core/listings/reports";
import { getRateLimiter, getReports } from "@/server/container";
import { getCurrentUser } from "@/server/session";

export async function reportListingAction(id: string, input: { reason: string; details: string }): Promise<ReportResult | "failed"> {
  try {
    // Dữ liệu từ trình duyệt có thể bị sửa, nên ép về chữ rồi mới kiểm tra.
    return await reportListing({ reports: getReports(), limiter: getRateLimiter() }, await getCurrentUser(), String(id), {
      reason: String(input?.reason), details: String(input?.details ?? ""),
    });
  } catch (error) {
    console.error("Báo cáo tin lỗi:", error instanceof Error ? error.message : "không rõ");
    return "failed";
  }
}
