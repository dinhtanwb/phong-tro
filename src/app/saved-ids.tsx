import { unstable_rethrow } from "next/navigation";
import { getFavorites } from "@/server/container";
import { getCurrentUser } from "@/server/session";
import { SyncSaved } from "./saved";

async function findIds(): Promise<string[]> {
  try {
    const user = await getCurrentUser();
    return user ? await getFavorites().listIds(user.id) : [];
  } catch (error) {
    // Next.js báo "trang này phải dựng lúc có yêu cầu" bằng cách ném lỗi, không được nuốt mất.
    unstable_rethrow(error);
    console.error("Không đọc được tin đã lưu:", error instanceof Error ? error.message : "không rõ");
    return [];
  }
}

/** Đặt ở khung trang. Lỗi ở phần này không được làm hỏng việc tìm và xem phòng. */
export async function SavedIds() {
  return <SyncSaved ids={await findIds()} />;
}
