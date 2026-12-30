import type { RateRule } from "@/core/accounts/rate-limit";
import { getRateLimiter } from "@/server/container";
import { saveError } from "@/server/report-error";
import { limitVisitor } from "@/server/visitor";

/** Tính chung mọi người: chỉ cần biết có lỗi gì, không cần đếm đủ. Cũng chặn việc gửi rác làm đầy bảng. */
const RULE: RateRule = { max: 50, minutes: 10 };
const MAX_BYTES = 4_000;

/** POST /api/loi: lỗi JavaScript trên trình duyệt. Luôn trả lời như nhau. */
export async function POST(request: Request) {
  const done = () => new Response(null, { status: 204 });
  if (!(Number(request.headers.get("content-length") ?? NaN) <= MAX_BYTES)) return done();
  try {
    const { message, path }: { message?: unknown; path?: unknown } = JSON.parse(await request.text()) ?? {};
    if (typeof message !== "string" || typeof path !== "string") return done();
    if ((await limitVisitor("bao-loi")) > 0) return done();
    if (await getRateLimiter().take("bao-loi", RULE)) return done();
    await saveError("browser", `Trang ${path}`, message);
  } catch {
    // Gửi sai định dạng hoặc cơ sở dữ liệu đang hỏng: bỏ qua.
  }
  return done();
}
