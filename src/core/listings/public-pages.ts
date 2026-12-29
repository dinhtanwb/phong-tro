import type { ListingRepository, SchoolDirectory, WardDirectory } from "./ports";
import { schoolPath, schoolsWithListings } from "./school-page";
import { wardPath } from "./ward-slug";

/** Một sitemap chứa tối đa 50.000 địa chỉ, chừa chỗ cho các trang khác. */
const MAX_LISTINGS = 45_000;

export type PublicPage = { path: string; updatedAt?: Date };

/** Các trang nên có trên công cụ tìm kiếm. Không gồm phòng minh họa, và khu vực hay trường chưa có phòng. */
export async function getPublicPages(deps: { listings: ListingRepository; wards: WardDirectory; schools: SchoolDirectory }): Promise<PublicPage[]> {
  const listings = await deps.listings.findIndexable(MAX_LISTINGS);
  const busy = new Set(listings.map(({ ward }) => ward));
  return [
    { path: "/" },
    { path: "/quy-dinh-dang-tin" },
    ...deps.wards.wardNames().filter((name) => busy.has(name)).map((name) => ({ path: wardPath(deps.wards, name) })),
    ...schoolsWithListings(deps.schools, listings).map(({ code }) => ({ path: schoolPath(code) })),
    ...listings.map(({ id, updatedAt }) => ({ path: `/phong/${id}`, updatedAt })),
  ];
}
