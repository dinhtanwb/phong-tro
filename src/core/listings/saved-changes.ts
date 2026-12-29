import type { ListingStatus } from "./types";

/** Tin đã lưu, kèm những gì người lưu đã biết về nó. `monthlyRent` là giá hiện tại. */
export type SavedListing = {
  id: string; status: ListingStatus; title: string; savedAt: Date; monthlyRent: number;
  /** Giá lúc lưu, hoặc lúc bấm "Đã xem" gần nhất. null với tin lưu trước khi có chức năng này. */
  knownRent: number | null;
  knownRented: boolean;
  /** Trống nếu chưa ghi. */
  note: string;
};

export type SavedChange = { kind: "rent"; before: number } | { kind: "rented" } | { kind: "available" };

/** Điều người lưu chưa biết. Tin đang ẩn hoặc chờ duyệt thì không báo gì: giá mới có thể chưa được duyệt, và tin có thể sớm hiện lại. */
export function changeOf({ status, monthlyRent, knownRent, knownRented }: Pick<SavedListing, "status" | "monthlyRent" | "knownRent" | "knownRented">): SavedChange | null {
  if (status === "rented") return knownRented ? null : { kind: "rented" };
  if (status !== "published") return null;
  if (knownRent !== null && knownRent !== monthlyRent) return { kind: "rent", before: knownRent };
  return knownRented ? { kind: "available" } : null;
}

export const countChanges = (saved: readonly SavedListing[]) => saved.filter((item) => changeOf(item) !== null).length;
