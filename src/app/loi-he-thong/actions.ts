"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { resolveError } from "@/core/ops/errors";
import { getErrorLog } from "@/server/container";
import { reportError } from "@/server/report-error";
import { getCurrentUser } from "@/server/session";

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu xong. */
export async function resolveErrorAction(key: string): Promise<string> {
  let result;
  try {
    result = await resolveError(getErrorLog(), await getCurrentUser(), String(key));
  } catch (error) {
    reportError("Xóa lỗi khỏi danh sách", error);
    return "Chưa xóa được. Bạn thử lại sau ít phút.";
  }
  if (result === "sign_in") redirect("/dang-nhap?tiep=/loi-he-thong");
  if (result === "wrong_role") redirect("/khong-co-quyen");
  refresh();
  return "";
}
