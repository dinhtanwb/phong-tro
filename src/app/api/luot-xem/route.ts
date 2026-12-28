import { recordView } from "@/core/listings/record-view";
import { getViewCounter } from "@/server/container";
import { getCurrentUser } from "@/server/session";

/** POST /api/luot-xem?id=... Trình duyệt gọi một lần cho mỗi phòng, nên máy tìm kiếm và việc tải trước trang không bị tính. */
export async function POST(request: Request) {
  try {
    await recordView(getViewCounter(), await getCurrentUser(), new URL(request.url).searchParams.get("id") ?? "");
  } catch (error) {
    console.error("Đếm lượt xem lỗi:", error instanceof Error ? error.message : "không rõ");
  }
  // Luôn trả lời như nhau: người xem không cần biết có đếm được hay không.
  return new Response(null, { status: 204 });
}
