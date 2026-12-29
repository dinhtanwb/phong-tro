import { recordView } from "@/core/listings/record-view";
import { getViewCounter } from "@/server/container";
import { getCurrentUser } from "@/server/session";
import { reportError } from "@/server/report-error";
import { limitVisitor } from "@/server/visitor";

/** POST /api/luot-xem?id=... Trình duyệt gọi một lần cho mỗi phòng, nên máy tìm kiếm và việc tải trước trang không bị tính. */
export async function POST(request: Request) {
  try {
    if ((await limitVisitor("luot-xem")) === 0) await recordView(getViewCounter(), await getCurrentUser(), new URL(request.url).searchParams.get("id") ?? "");
  } catch (error) {
    reportError("Đếm lượt xem", error);
  }
  // Luôn trả lời như nhau: người xem không cần biết có đếm được hay không.
  return new Response(null, { status: 204 });
}
