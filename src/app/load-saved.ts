import "server-only";
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import type { SavedListing } from "@/core/listings/saved-changes";
import { getFavorites } from "@/server/container";
import { getCurrentUser } from "@/server/session";

/** Tin đã lưu của người đang đăng nhập, cho khung trang. Lỗi ở phần này không được làm hỏng việc tìm và xem phòng. */
export const loadSaved = cache(async (): Promise<SavedListing[]> => {
  try {
    const user = await getCurrentUser();
    return user ? await getFavorites().list(user.id) : [];
  } catch (error) {
    // Next.js báo "trang này phải dựng lúc có yêu cầu" bằng cách ném lỗi, không được nuốt mất.
    unstable_rethrow(error);
    console.error("Không đọc được tin đã lưu:", error instanceof Error ? error.message : "không rõ");
    return [];
  }
});
