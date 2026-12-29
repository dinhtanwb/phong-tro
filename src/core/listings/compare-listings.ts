import { getListingDetail, type ListingDetailData } from "./get-listing-detail";
import { moveInCost, monthlyCost, type Usage } from "./monthly-cost";
import type { ImageUrls, ListingRepository } from "./ports";

export const MIN_COMPARE = 2;
export const MAX_COMPARE = 3;

/** Mức dùng giống nhau cho mọi phòng, để tổng chi phí so được với nhau. */
export const COMPARE_USAGE: Usage = { kwh: 100, m3: 4, people: 1, vehicles: 1 };

export type ComparedListing = ListingDetailData & {
  /** Tiền phòng cộng các phí theo COMPARE_USAGE. */
  monthlyTotal: number;
  moveIn: number;
};

/** Giữ thứ tự của ids. Tin không còn hiển thị thì bỏ qua, `missing` là số tin bị bỏ. */
export async function compareListings(
  deps: { listings: ListingRepository; images: ImageUrls }, ids: string[],
): Promise<{ items: ComparedListing[]; missing: number }> {
  const wanted = [...new Set(ids)].slice(0, MAX_COMPARE);
  const found = (await Promise.all(wanted.map((id) => getListingDetail(deps, id)))).filter((listing) => listing !== null);
  return {
    items: found.map((listing) => ({
      ...listing, monthlyTotal: monthlyCost(listing.monthlyRent, listing.fees, COMPARE_USAGE).total, moveIn: moveInCost(listing.monthlyRent, listing.deposit),
    })),
    missing: wanted.length - found.length,
  };
}

/** Vị trí của các giá trị tốt nhất. Rỗng nếu mọi phòng bằng nhau, vì khi đó không có gì để nêu. */
export function bestOf(values: number[], prefer: "low" | "high"): number[] {
  const best = prefer === "low" ? Math.min(...values) : Math.max(...values);
  return values.every((value) => value === best) ? [] : values.flatMap((value, i) => (value === best ? [i] : []));
}
