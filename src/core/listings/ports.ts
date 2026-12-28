import type { ListingFilters } from "./listing-filters";
import type { ListingDetail, ListingSummary } from "./types";

/** Core chỉ biết hợp đồng này. Cách lưu trữ nằm trong src/infrastructure. */
export interface ListingRepository {
  countPublished(filters: ListingFilters): Promise<number>;
  /** Theo filters.sort. Cùng giá thì tin mới trước. */
  findPublished(query: { filters: ListingFilters; limit: number; offset: number }): Promise<ListingSummary[]>;
  /** null nếu id sai định dạng, không tồn tại, hoặc tin không ở trạng thái đang hiển thị. */
  findPublishedById(id: string): Promise<ListingDetail | null>;
  /** Số tin đang hiển thị ở từng phường. */
  countPublishedByWard(): Promise<{ ward: string; total: number }[]>;
  findAmenities(): Promise<{ code: string; name: string }[]>;
}

/** Danh mục phường, xã, đặc khu hiện hành của TP.HCM. */
export interface WardDirectory {
  wardNames(): string[];
}

export interface ImageUrls {
  toPublicUrl(key: string): string;
}
