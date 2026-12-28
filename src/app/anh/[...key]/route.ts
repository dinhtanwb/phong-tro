import { detectImageType } from "@/core/listings/images";
import { readLocalImage } from "@/server/container";

/** Chỉ phục vụ ảnh lưu trên máy lúc phát triển. Khi chạy thật, ảnh lấy thẳng từ IMAGE_BASE_URL. */
export async function GET(_: Request, { params }: RouteContext<"/anh/[...key]">) {
  const bytes = await readLocalImage((await params).key.join("/"));
  const type = bytes && detectImageType(bytes);
  if (!bytes || !type) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff" } });
}
