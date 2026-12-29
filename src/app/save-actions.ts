"use server";

import { MAX_FAVORITES, saveListing, unsaveListing } from "@/core/listings/favorites";
import { getFavorites } from "@/server/container";
import { getCurrentUser } from "@/server/session";

/** "sign_in" thì trình duyệt tự chuyển sang trang đăng nhập. `error` là câu báo lỗi. */
export type SaveResult = "done" | "sign_in" | { error: string };

export async function saveListingAction(id: string): Promise<SaveResult> {
  try {
    const result = await saveListing(getFavorites(), await getCurrentUser(), String(id));
    switch (result) {
      case "saved": return "done";
      case "sign_in": return "sign_in";
      case "not_found": return { error: "Tin này không còn hiển thị." };
      case "too_many": return { error: `Bạn đã lưu đủ ${MAX_FAVORITES} tin. Bỏ lưu bớt rồi thử lại.` };
    }
  } catch (error) {
    console.error("Lưu tin lỗi:", error instanceof Error ? error.message : "không rõ");
    return { error: "Chưa lưu được. Bạn thử lại sau ít phút." };
  }
}

export async function unsaveListingAction(id: string): Promise<SaveResult> {
  try {
    return (await unsaveListing(getFavorites(), await getCurrentUser(), String(id))) === "removed" ? "done" : "sign_in";
  } catch (error) {
    console.error("Bỏ lưu tin lỗi:", error instanceof Error ? error.message : "không rõ");
    return { error: "Chưa bỏ lưu được. Bạn thử lại sau ít phút." };
  }
}
