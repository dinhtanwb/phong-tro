"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { MAX_SAVED_FILTERS, removeFilter, saveFilter } from "@/core/listings/saved-filters";
import { getSavedFilterStore } from "@/server/container";
import { getCurrentUser } from "@/server/session";
import type { SaveResult } from "../save-actions";

export async function saveFilterAction(query: string, name: string): Promise<SaveResult> {
  try {
    const result = await saveFilter(getSavedFilterStore(), await getCurrentUser(), String(query), String(name));
    switch (result) {
      case "saved": return "done";
      case "sign_in": return "sign_in";
      case "empty": return { error: "Bạn chọn ít nhất một điều kiện rồi mới lưu." };
      case "too_many": return { error: `Bạn đã lưu đủ ${MAX_SAVED_FILTERS} bộ lọc. Xóa bớt rồi thử lại.` };
    }
  } catch (error) {
    console.error("Lưu bộ lọc lỗi:", error instanceof Error ? error.message : "không rõ");
    return { error: "Chưa lưu được. Bạn thử lại sau ít phút." };
  }
}

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu xong. */
export async function removeFilterAction(id: string): Promise<string> {
  let result;
  try {
    result = await removeFilter(getSavedFilterStore(), await getCurrentUser(), String(id));
  } catch (error) {
    console.error("Xóa bộ lọc lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa xóa được. Bạn thử lại sau ít phút.";
  }
  if (result === "sign_in") redirect("/dang-nhap?tiep=/bo-loc-da-luu");
  refresh();
  return "";
}
