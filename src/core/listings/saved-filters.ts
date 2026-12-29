import type { CurrentUser } from "../accounts/ports";
import { cleanText } from "./draft";
import { activeGroups, NO_FILTERS, parseFilters, toQuery, type ListingFilters, type RawParams } from "./listing-filters";
import type { ListingRepository, SavedFilterStore } from "./ports";

export const MAX_SAVED_FILTERS = 20;
const MAX_NAME_LENGTH = 300;

/** `query` là phần sau dấu "?" của trang tìm phòng, đã chuẩn hóa. `name` là mô tả các điều kiện lúc lưu. */
export type SavedFilter = { id: string; name: string; query: string; createdAt: Date };

type Actor = Pick<CurrentUser, "id"> | null;

/** Đọc lại bộ lọc từ chuỗi trên URL. */
export function filtersOf(query: string): ListingFilters {
  const params: RawParams = {};
  for (const [name, value] of new URLSearchParams(query)) params[name] = name in params ? [params[name]!, value].flat() : value;
  return parseFilters(params);
}

/** Cùng điều kiện thì cùng một chuỗi. Bỏ số trang và cách xem, vì đó không phải là điều kiện. */
export const savedQueryOf = (filters: ListingFilters) => toQuery({ ...filters, view: NO_FILTERS.view });

/** Lưu lại bộ lọc đã có thì vẫn là "saved", không tạo thêm. `query` và `name` đến từ trình duyệt nên phải làm sạch. */
export async function saveFilter(
  store: Pick<SavedFilterStore, "add">, actor: Actor, query: string, name: string,
): Promise<"saved" | "empty" | "too_many" | "sign_in"> {
  if (!actor) return "sign_in";
  const filters = filtersOf(query);
  const cleanName = cleanText(name, MAX_NAME_LENGTH);
  if (activeGroups(filters).length === 0 || !cleanName) return "empty";
  return store.add(actor.id, { query: savedQueryOf(filters), name: cleanName }, MAX_SAVED_FILTERS);
}

export async function removeFilter(store: Pick<SavedFilterStore, "remove">, actor: Actor, id: string): Promise<"removed" | "sign_in"> {
  if (!actor) return "sign_in";
  await store.remove(actor.id, id);
  return "removed";
}

/** Các bộ lọc đã lưu kèm số phòng đang khớp. */
export async function getSavedFilters(
  deps: { savedFilters: Pick<SavedFilterStore, "list">; listings: Pick<ListingRepository, "countPublished"> }, profileId: string,
): Promise<(SavedFilter & { total: number })[]> {
  const saved = await deps.savedFilters.list(profileId);
  return Promise.all(saved.map(async (item) => ({ ...item, total: await deps.listings.countPublished(filtersOf(item.query)) })));
}
