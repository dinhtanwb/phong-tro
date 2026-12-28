import { isKitchenCode, KITCHEN_CODES, ROOM_TYPES, type KitchenCode, type RoomType } from "./types";

/** Cách xem kết quả. Giá trị đầu là mặc định và không ghi lên URL. */
export const VIEWS = ["danh_sach", "ban_do"] as const;
export type ListingView = (typeof VIEWS)[number];

/** Giá trị đầu là mặc định và không ghi lên URL. */
export const SORTS = ["gia_giam", "gia_tang", "moi_nhat", "gan_truong"] as const;
export type ListingSort = (typeof SORTS)[number];
const DEFAULT_SORT: ListingSort = SORTS[0];

/** Chọn trường thì xếp gần trước. Bỏ trường thì không còn xếp theo khoảng cách được nữa. */
export function withUniversity(filters: ListingFilters, university: string | undefined): ListingFilters {
  const sort = university ? "gan_truong" : filters.sort === "gan_truong" ? DEFAULT_SORT : filters.sort;
  return { ...filters, university, sort, radiusKm: university ? filters.radiusKm : DEFAULT_RADIUS_KM };
}

export type ListingFilters = {
  /** Thứ tự kết quả. Không phải điều kiện lọc nên không nằm trong FilterGroup. */
  sort: ListingSort;
  view: ListingView;
  /** Tìm trong tiêu đề và địa chỉ. Phải khớp mọi từ. */
  keyword?: string;
  /** Tên phường, xã, đặc khu hiện hành. */
  area?: string;
  /** Mã trường. Chỉ lấy phòng trong bán kính radiusKm, tính theo đường chim bay. */
  university?: string;
  /** Chỉ có tác dụng khi đã chọn trường. */
  radiusKm: number;
  minRent?: number;
  maxRent?: number;
  minSize?: number;
  maxSize?: number;
  /** Khớp một trong các số đã chọn. */
  bedrooms: number[];
  /** Khớp một trong các loại. */
  roomTypes: RoomType[];
  /** Khớp một trong các kiểu bếp. */
  kitchens: KitchenCode[];
  /** Mã tiện ích, không gồm kiểu bếp. Phòng phải có đủ tất cả. */
  amenities: string[];
};

/** Mỗi nhóm được hiện và bỏ đi như một điều kiện. */
export type FilterGroup = "keyword" | "area" | "university" | "bedrooms" | "rent" | "size" | "roomTypes" | "kitchens" | "amenities";

export const RADIUS_CHOICES = [1, 2, 3, 5, 10];
const DEFAULT_RADIUS_KM = 3;

export const NO_FILTERS: ListingFilters = { sort: DEFAULT_SORT, view: VIEWS[0], radiusKm: DEFAULT_RADIUS_KM, bedrooms: [], roomTypes: [], kitchens: [], amenities: [] };

export const BEDROOM_CHOICES = [1, 2, 3];

// Nằm trong giới hạn kiểu integer và smallint, để số quá lớn trên URL không gây lỗi cơ sở dữ liệu.
const MAX_RENT = 1_000_000_000;
const MAX_SIZE = 10_000;

export type RawParams = Record<string, string | string[] | undefined>;

/** Dùng cả khi đọc lẫn khi ghi URL, để gõ dở dấu cách không làm URL lệch với ô nhập. */
function cleanKeyword(value: string | string[] | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.replaceAll("\0", "").normalize("NFC").replace(/\s+/g, " ").trim().slice(0, 100).trim() || undefined;
}

const list = (value: string | string[] | undefined) => [...new Set([value ?? []].flat())];

function parseNumber(value: string | string[] | undefined, max: number): number | undefined {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return undefined;
  return Math.min(Number(value), max);
}

function parseRange(from: string | string[] | undefined, to: string | string[] | undefined, max: number) {
  const low = parseNumber(from, max);
  const high = parseNumber(to, max);
  return low !== undefined && high !== undefined && low > high ? [high, low] : [low, high];
}

/** Giá trị trên URL do người dùng sửa được: phần nào sai thì bỏ qua phần đó. */
export function parseFilters(params: RawParams): ListingFilters {
  const [minRent, maxRent] = parseRange(params.gia_tu, params.gia_den, MAX_RENT);
  const [minSize, maxSize] = parseRange(params.dt_tu, params.dt_den, MAX_SIZE);
  const area = typeof params.khu_vuc === "string" ? params.khu_vuc.trim() : "";
  const types = list(params.loai);
  const bedrooms = list(params.pn);
  const kitchens = list(params.bep);
  const university = typeof params.truong === "string" && /^[a-z0-9_]{1,40}$/.test(params.truong) ? params.truong : undefined;
  const sort = SORTS.find((value) => value === params.sap_xep) ?? DEFAULT_SORT;
  return {
    sort: sort === "gan_truong" && !university ? DEFAULT_SORT : sort,
    view: VIEWS.find((view) => view === params.xem) ?? VIEWS[0],
    keyword: cleanKeyword(params.tu_khoa),
    // PostgreSQL không nhận ký tự \0 trong chuỗi.
    area: area && area.length <= 100 && !area.includes("\0") ? area : undefined,
    university,
    radiusKm: (university && RADIUS_CHOICES.find((km) => String(km) === params.ban_kinh)) || DEFAULT_RADIUS_KM,
    minRent,
    maxRent,
    minSize,
    maxSize,
    bedrooms: BEDROOM_CHOICES.filter((n) => bedrooms.includes(String(n))),
    roomTypes: ROOM_TYPES.filter((type) => types.includes(type)),
    kitchens: KITCHEN_CODES.filter((code) => kitchens.includes(code)),
    amenities: list(params.tien_ich).filter((code) => /^[a-z_]{1,40}$/.test(code) && !isKitchenCode(code)).slice(0, 20),
  };
}

/** Ngược với parseFilters. Bỏ trống phần không lọc để URL ngắn gọn. */
export function toQuery(filters: ListingFilters, page = 1): string {
  const query = new URLSearchParams();
  const add = (name: string, value: string | number | undefined) => {
    if (value !== undefined) query.append(name, String(value));
  };
  add("tu_khoa", cleanKeyword(filters.keyword));
  add("khu_vuc", filters.area);
  add("truong", filters.university);
  if (filters.university && filters.radiusKm !== DEFAULT_RADIUS_KM) add("ban_kinh", filters.radiusKm);
  filters.bedrooms.forEach((n) => add("pn", n));
  add("gia_tu", filters.minRent);
  add("gia_den", filters.maxRent);
  add("dt_tu", filters.minSize);
  add("dt_den", filters.maxSize);
  filters.roomTypes.forEach((type) => add("loai", type));
  filters.kitchens.forEach((code) => add("bep", code));
  filters.amenities.forEach((code) => add("tien_ich", code));
  if (filters.sort !== DEFAULT_SORT) add("sap_xep", filters.sort);
  if (filters.view !== VIEWS[0]) add("xem", filters.view);
  if (page > 1) add("trang", page);
  return query.toString();
}

export function activeGroups(filters: ListingFilters): FilterGroup[] {
  const groups: [FilterGroup, boolean][] = [
    ["keyword", filters.keyword !== undefined],
    ["area", filters.area !== undefined],
    ["university", filters.university !== undefined],
    ["bedrooms", filters.bedrooms.length > 0],
    ["rent", filters.minRent !== undefined || filters.maxRent !== undefined],
    ["size", filters.minSize !== undefined || filters.maxSize !== undefined],
    ["roomTypes", filters.roomTypes.length > 0],
    ["kitchens", filters.kitchens.length > 0],
    ["amenities", filters.amenities.length > 0],
  ];
  return groups.filter(([, active]) => active).map(([group]) => group);
}

export function withoutGroup(filters: ListingFilters, group: FilterGroup): ListingFilters {
  switch (group) {
    case "keyword": return { ...filters, keyword: undefined };
    case "area": return { ...filters, area: undefined };
    case "university": return withUniversity(filters, undefined);
    case "bedrooms": return { ...filters, bedrooms: [] };
    case "rent": return { ...filters, minRent: undefined, maxRent: undefined };
    case "size": return { ...filters, minSize: undefined, maxSize: undefined };
    case "roomTypes": return { ...filters, roomTypes: [] };
    case "kitchens": return { ...filters, kitchens: [] };
    case "amenities": return { ...filters, amenities: [] };
  }
}
