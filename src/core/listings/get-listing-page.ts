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

export async function getListingPage(deps: { listings: ListingRepository; images: ImageUrls }, page: number) {
  const [total, rows] = await Promise.all([
    deps.listings.countPublished(),
    deps.listings.findPublished({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
  ]);

  const items: ListingCardData[] = rows.map(({ coverImageKey, ...listing }) => ({
    ...listing,
    coverImageUrl: coverImageKey ? deps.images.toPublicUrl(coverImageKey) : null,
  }));

  return { total, page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)), items };
}
