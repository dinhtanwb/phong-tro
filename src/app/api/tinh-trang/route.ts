import { checkHealth } from "@/core/ops/health";
import { coreProbes } from "@/server/health";

/** GET /api/tinh-trang: 200 khi tìm và xem phòng được, 503 khi không. Ai cũng gọi được, nên không nói hỏng ở đâu. */
export async function GET() {
  const isOk = (await checkHealth(coreProbes)).every((check) => check.isOk);
  return Response.json({ ok: isOk }, { status: isOk ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
