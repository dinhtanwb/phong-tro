import { areaInfo } from "@/core/listings/area-info";
import { getContainer } from "@/server/container";

/** GET /api/khu-vuc?ten=Phường Diên Hồng. Dữ liệu công khai. Trình duyệt phải hỏi lại mỗi lần, để danh mục mới có hiệu lực ngay. */
export async function GET(request: Request) {
  const info = areaInfo(getContainer(), new URL(request.url).searchParams.get("ten") ?? "");
  if (!info) return Response.json({ error: "Không có khu vực này." }, { status: 404 });
  return Response.json(info, { headers: { "Cache-Control": "no-cache" } });
}
