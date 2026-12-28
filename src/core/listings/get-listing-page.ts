import { activeGroups, withoutGroup, type FilterGroup, type ListingFilters } from "./listing-filters";
import type { ImageUrls, ListingRepository } from "./ports";
import type { ListingSummary } from "./types";

export const PAGE_SIZE = 12;
/** Chặn số trang vô lý trên URL, để không tạo offset quá lớn cho cơ sở dữ liệu. */
const MAX_PAGE = 10_000;

export type ListingCardData = Omit<ListingSummary, "coverImageKey"> & { coverImageUrl: string | null };

/** Giá trị trên URL do người dùng sửa được: sai định dạng thì coi như trang 1. */
export function parsePage(value: string | string[] | undefined): number {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return 1;
  return Math.min(Number(value), MAX_PAGE);
}

export async function getListingPage(
  deps: { listings: ListingRepository; images: ImageUrls },
  { page, filters }: { page: number; filters: ListingFilters },
) {
  const [total, rows] = await Promise.all([
    deps.listings.countPublished(filters),
    deps.listings.findPublished({ filters, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
  ]);

  const items: ListingCardData[] = rows.map(({ coverImageKey, ...listing }) => ({
    ...listing,
    coverImageUrl: coverImageKey ? deps.images.toPublicUrl(coverImageKey) : null,
  }));

  const suggestions = total === 0 ? await suggestLooserFilters(deps.listings, filters) : [];
  return { total, page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)), items, suggestions };
}

/** Bỏ từng điều kiện một, chỉ giữ gợi ý thật sự ra kết quả, nhiều kết quả nhất trước. */
async function suggestLooserFilters(listings: ListingRepository, filters: ListingFilters) {
  const suggestions: { group: FilterGroup; total: number }[] = await Promise.all(
    activeGroups(filters).map(async (group) => ({
      group,
      total: await listings.countPublished(withoutGroup(filters, group)),
    })),
  );
  return suggestions.filter((s) => s.total > 0).toSorted((a, b) => b.total - a.total);
}
