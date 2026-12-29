import "server-only";
import { after } from "next/server";
import { cleanMessage, recordError } from "@/core/ops/errors";
import type { ErrorSource } from "@/core/ops/ports";
import { getErrorLog } from "./container";

/** Lưu lỗi cho admin xem. Không bao giờ ném lỗi: cơ sở dữ liệu hỏng thì vẫn còn dòng trong log của máy chủ. */
export async function saveError(source: ErrorSource, task: string, error: unknown): Promise<void> {
  try {
    await recordError(getErrorLog(), { source, task, error });
  } catch {
    console.error("Không lưu được lỗi vào cơ sở dữ liệu.");
  }
}

/** Dùng ở mọi chỗ bắt lỗi. `task` là việc đang làm, ví dụ "Gửi duyệt". */
export function reportError(task: string, error: unknown): void {
  console.error(`${task} lỗi:`, cleanMessage(error));
  // Lưu sau khi đã trả lời, để người dùng không phải chờ.
  const save = () => saveError("server", task, error);
  try {
    after(save);
  } catch {
    // Không nằm trong một yêu cầu nào.
    void save();
  }
}
