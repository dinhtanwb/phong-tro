import { MAX_IMAGE_BYTES } from "@/core/listings/images";
import { uploadImage, type UploadError } from "@/core/listings/upload-image";
import { getContainer, getImageStorage, getRateLimiter } from "@/server/container";
import { getCurrentUser } from "@/server/session";
import { reportError } from "@/server/report-error";

const STATUS: Record<UploadError, number> = { sign_in: 401, wrong_role: 403, too_large: 413, not_image: 415, too_many: 429 };
const fail = (error: UploadError) => Response.json({ error }, { status: STATUS[error] });

/** POST /api/anh, thân là nội dung tệp ảnh. Trang khác không gọi hộ được vì cookie phiên là SameSite=Lax. */
export async function POST(request: Request) {
  // Kiểm tra trước khi đọc, để không nạp tệp quá lớn vào bộ nhớ.
  const length = Number(request.headers.get("content-length") ?? NaN);
  if (!(length <= MAX_IMAGE_BYTES)) return fail("too_large");
  try {
    const user = await getCurrentUser();
    if (!user) return fail("sign_in");
    const result = await uploadImage({ storage: getImageStorage(), limiter: getRateLimiter() }, user, new Uint8Array(await request.arrayBuffer()));
    if (!result.ok) return fail(result.error);
    return Response.json({ key: result.key, url: getContainer().images.toPublicUrl(result.key) }, { status: 201 });
  } catch (error) {
    reportError("Tải ảnh", error);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
