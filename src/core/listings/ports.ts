import type { ListingSummary } from "./types";

/** Core chỉ biết hợp đồng này. Cách lưu trữ nằm trong src/infrastructure. */
export interface ListingRepository {
  countPublished(): Promise<number>;
  findLatestPublished(limit: number): Promise<ListingSummary[]>;
}

export interface ImageUrls {
  toPublicUrl(key: string): string;
}
