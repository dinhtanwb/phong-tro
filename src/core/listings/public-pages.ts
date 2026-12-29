import type { ListingRepository } from "./ports";

/** Một sitemap chứa tối đa 50.000 địa chỉ, chừa chỗ cho các trang khác. */
const MAX_LISTINGS = 45_000;

export type PublicPage = { path: string; updatedAt?: Date };

/** Các trang nên có trên công cụ tìm kiếm. Không gồm phòng minh họa. */
export async function getPublicPages(deps: { listings: ListingRepository }): Promise<PublicPage[]> {
  const listings = await deps.listings.findIndexable(MAX_LISTINGS);
  return [
    { path: "/" },
    { path: "/quy-dinh-dang-tin" },
    ...listings.map(({ id, updatedAt }) => ({ path: `/phong/${id}`, updatedAt })),
  ];
}
