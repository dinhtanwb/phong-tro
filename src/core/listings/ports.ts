import type { ListingDetail, ListingSummary } from "./types";

/** Core chỉ biết hợp đồng này. Cách lưu trữ nằm trong src/infrastructure. */
export interface ListingRepository {
  countPublished(): Promise<number>;
  /** Mới nhất trước. */
  findPublished(range: { limit: number; offset: number }): Promise<ListingSummary[]>;
  /** null nếu id sai định dạng, không tồn tại, hoặc tin không ở trạng thái đang hiển thị. */
  findPublishedById(id: string): Promise<ListingDetail | null>;
}

export interface ImageUrls {
  toPublicUrl(key: string): string;
}
