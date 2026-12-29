import type { MetadataRoute } from "next";
import { siteBase } from "@/server/links";
import { ALLOW_INDEXING } from "./indexing";

// Đọc APP_URL lúc chạy, không cố định từ lúc build.
export const dynamic = "force-dynamic";

/**
 * Việc chặn nằm ở thẻ robots trong từng trang, không nằm ở đây: cấm vào trang thì Google không đọc được thẻ đó,
 * và vẫn có thể hiện địa chỉ trang. Khung xem trước của Zalo, Facebook cũng cần đọc được trang.
 */
export default function robots(): MetadataRoute.Robots {
  const base = siteBase();
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: ALLOW_INDEXING && base ? new URL("/sitemap.xml", base).href : undefined,
  };
}
