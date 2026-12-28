"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { cleanDraft, type DraftValues } from "@/core/listings/draft";
import { saveDraft } from "@/core/listings/save-draft";
import { getDrafts, removeImages } from "@/server/container";
import { getCurrentUser } from "@/server/session";

export interface DraftState {
  outcome?: "saved" | "not_found" | "too_many" | "failed";
}

export interface SaveRequest {
  values: DraftValues;
  /** Người dùng muốn xem các chỗ còn thiếu sau khi lưu. */
  check: boolean;
}

export async function saveDraftAction(id: string | null, _: DraftState, { values, check }: SaveRequest): Promise<DraftState> {
  let result;
  try {
    // Dữ liệu từ trình duyệt có thể bị sửa, nên làm sạch lại trên máy chủ.
    result = await saveDraft({ drafts: getDrafts(), removeImages }, await getCurrentUser(), typeof id === "string" ? id : null, cleanDraft({ ...values }));
  } catch (error) {
    console.error("Lưu nháp lỗi:", error instanceof Error ? error.message : "không rõ");
    return { outcome: "failed" };
  }
  if (result.status === "sign_in") redirect("/dang-nhap?tiep=/tin-cua-toi");
  if (result.status === "wrong_role") redirect("/khong-co-quyen");
  if (result.status !== "saved") return { outcome: result.status };
  // Nháp mới: chuyển sang địa chỉ riêng của nó, để lần lưu sau không tạo thêm bản nữa.
  if (id === null) redirect(`/tin-cua-toi/dang-tin/${result.id}?da_luu=1${check ? "&kiem_tra=1" : ""}`);
  refresh();
  return { outcome: "saved" };
}
