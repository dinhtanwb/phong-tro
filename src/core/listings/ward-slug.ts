import type { WardDirectory } from "./ports";

/** Bỏ dấu, giữ loại đơn vị vì có phường và xã trùng tên. */
const plainSlug = (name: string) =>
  name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const cache = new WeakMap<WardDirectory, Map<string, string>>();

/** Tên phường tới địa chỉ. "Xã Thanh An" và "Xã Thạnh An" bỏ dấu thì giống nhau, nên những nơi như vậy có thêm mã hành chính. */
function slugsOf(wards: WardDirectory): Map<string, string> {
  let slugs = cache.get(wards);
  if (!slugs) {
    const groups = Map.groupBy(wards.wardNames(), plainSlug);
    slugs = new Map([...groups].flatMap(([slug, names]) => names.map((name): [string, string] => [name, names.length > 1 ? `${slug}-${wards.codeOf(name)}` : slug])));
    cache.set(wards, slugs);
  }
  return slugs;
}

/** "Phường Diên Hồng" thành "/khu-vuc/phuong-dien-hong". Tên không có trong danh mục thì mở bộ lọc theo tên đó. */
export function wardPath(wards: WardDirectory, name: string): string {
  const slug = slugsOf(wards).get(name);
  return slug ? `/khu-vuc/${slug}` : `/?khu_vuc=${encodeURIComponent(name)}`;
}

export const findWard = (wards: WardDirectory, slug: string): string | null => [...slugsOf(wards)].find(([, each]) => each === slug)?.[0] ?? null;
