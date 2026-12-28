export const FEE_TYPES = ["electricity", "water", "parking", "internet", "service"] as const;
export type FeeType = (typeof FEE_TYPES)[number];

export const FEE_UNITS = ["per_kwh", "per_m3", "per_person", "per_vehicle", "per_month"] as const;
export type FeeUnit = (typeof FEE_UNITS)[number];

/** amount là đơn giá, tính bằng đồng. 0 nghĩa là miễn phí. */
export type ListingFee = { type: FeeType; unit: FeeUnit; amount: number };
