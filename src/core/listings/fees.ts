export const FEE_TYPES = ["electricity", "water", "parking", "internet", "service"] as const;
export type FeeType = (typeof FEE_TYPES)[number];

export const FEE_UNITS = ["per_kwh", "per_m3", "per_person", "per_vehicle", "per_month"] as const;
export type FeeUnit = (typeof FEE_UNITS)[number];

/** amount là đơn giá, tính bằng đồng. 0 nghĩa là miễn phí. */
export type ListingFee = { type: FeeType; unit: FeeUnit; amount: number };

/** Các cách tính hợp lý cho từng loại phí, cách hay gặp nhất đứng đầu. */
export const FEE_UNIT_CHOICES: Record<FeeType, readonly [FeeUnit, ...FeeUnit[]]> = {
  electricity: ["per_kwh", "per_person", "per_month"],
  water: ["per_m3", "per_person", "per_month"],
  parking: ["per_vehicle", "per_month"],
  internet: ["per_month", "per_person"],
  service: ["per_month", "per_person"],
};

/** Lựa chọn "miễn phí" trong form, khi lưu tin thành đơn giá 0. */
export const FREE = "mien_phi";
