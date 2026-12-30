"use server";

import { refresh } from "next/cache";
import { getAccountStore } from "@/server/container";
import { reportError } from "@/server/report-error";
import { readText } from "../read-text";

export type VerifyState = "idle" | "verified" | "invalid" | "failed";

/** Không cần đăng nhập: người dùng hay mở thư trên thiết bị khác. Có mã trong thư là đủ chứng minh họ đọc được hộp thư. */
export async function verifyEmailAction(_: VerifyState, form: FormData): Promise<VerifyState> {
  try {
    if (!(await getAccountStore().verifyEmail(readText(form, "ma")))) return "invalid";
  } catch (error) {
    reportError("Xác nhận email", error);
    return "failed";
  }
  refresh();
  return "verified";
}
