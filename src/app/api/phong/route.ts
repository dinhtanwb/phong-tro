import { getListingsByIds } from "@/core/listings/get-listings-by-ids";
import { getContainer } from "@/server/container";

/** GET /api/phong?id=...&id=... Trả về thông tin công khai của các phòng đang hiển thị. */
export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.getAll("id");
  return Response.json(await getListingsByIds(getContainer(), ids), { headers: { "Cache-Control": "no-store" } });
}
