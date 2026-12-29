import type { MetadataRoute } from "next";
import { getPublicPages } from "@/core/listings/public-pages";
import { getContainer } from "@/server/container";
import { publicUrl } from "@/server/links";

// Danh sách phòng phải mới, và lúc build không có cơ sở dữ liệu.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await getPublicPages(getContainer());
  return pages.map(({ path, updatedAt }) => ({ url: publicUrl(path), lastModified: updatedAt }));
}
