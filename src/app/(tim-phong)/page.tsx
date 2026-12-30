import Link from "next/link";
import { getFilterOptions, type FilterOptions } from "@/core/listings/get-filter-options";
import { getListingMap, MAP_LIMIT } from "@/core/listings/get-listing-map";
import { getListingPage, parsePage } from "@/core/listings/get-listing-page";
import {
  activeGroups, parseFilters, toQuery, withoutGroup, type FilterGroup, type ListingFilters,
} from "@/core/listings/listing-filters";
import { savedQueryOf } from "@/core/listings/saved-filters";
import { ROOM_TYPES, type RoomType } from "@/core/listings/types";
import { getContainer } from "@/server/container";
import { CARD_GRID } from "../card-row";
import { EmptyState, primaryButton } from "../empty-state";
import { FilterForm } from "../filter-form";
import { HomeFooter } from "../home-footer";
import { Icon, type IconName } from "../icons";
import { formatMillion, formatSize, roomTypeLabels } from "../labels";
import { RememberList } from "../last-list";
import { ListingCard } from "../listing-card";
import { ResultsMap } from "../map/results-map";
import { SaveFilterButton } from "../save-filter-button";
import { RecentlyViewed } from "../recently-viewed";

// Không dựng trang lúc build: dữ liệu phải luôn mới, và CI build không có DATABASE_URL.
export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const [{ total, page, totalPages, items, suggestions }, options, mapItems] = await Promise.all([
    getListingPage(getContainer(), { page: parsePage(params.trang), filters }),
    getFilterOptions(getContainer(), filters),
    filters.view === "ban_do" ? getListingMap(getContainer(), filters) : [],
  ]);
  const groups = activeGroups(filters);
  const isFiltered = groups.length > 0;
  const isMap = filters.view === "ban_do";
  const withoutFilters = groups.reduce(withoutGroup, filters);

  return (
    <>
      <main className="group mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 sm:pt-12 sm:pb-14">
        {/* Cỡ chữ trên điện thoại phải vừa một dòng ở 360px. Rớt dòng lúc font tải xong là cả trang bị đẩy xuống. */}
        <h1 className="mb-6 text-center text-2xl leading-tight font-bold tracking-tight text-balance sm:mb-8 sm:text-4xl">Tìm phòng trọ tại TP.HCM</h1>
        <RememberList href={listHref(filters, page)} />
        <FilterForm
          filters={filters} options={options} total={total} categories={<Categories filters={filters} />}
          heading={<h2 className="text-xl font-bold tracking-tight sm:text-2xl">{total} phòng{isFiltered ? " phù hợp" : " đang cho thuê"}</h2>}
          viewLink={isMap && <Link href={listHref({ ...filters, view: "danh_sach" })} scroll={false} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-5 font-semibold text-white"><Icon name="grid" className="size-5" />Xem danh sách</Link>}
        />
        {isFiltered && (
          <ul aria-label="Điều kiện đang lọc" className="mt-3 flex flex-wrap gap-2">
            {groups.map((group) => (
              <li key={group}>
                <Link
                  href={listHref(withoutGroup(filters, group))}
                  scroll={false}
                  aria-label={`Bỏ điều kiện: ${describe(group, filters, options)}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-medium hover:border-ink"
                >
                  {describe(group, filters, options)} <span aria-hidden className="text-muted">✕</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href={listHref(withoutFilters)} scroll={false} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-brand">
                Xóa hết
              </Link>
            </li>
          </ul>
        )}
        {isFiltered && (
          <div className="mt-3">
            <SaveFilterButton key={savedQueryOf(filters)} query={savedQueryOf(filters)} name={groups.map((group) => describe(group, filters, options)).join(", ")} />
          </div>
        )}

        {total === 0 ? (
          isFiltered ? (
            <NoResults filters={filters} options={options} suggestions={suggestions} />
          ) : (
            <p className="mt-4 text-muted">Chưa có phòng nào đang hiển thị.</p>
          )
        ) : isMap ? (
          <>
            <ResultsMap
              items={mapItems} radiusKm={filters.radiusKm}
              school={options.schools.find((u) => u.code === filters.school)}
            />
            {total > MAP_LIMIT && (
              <p className="mt-2 text-sm text-muted">Bản đồ chỉ hiện {MAP_LIMIT} phòng đầu tiên. Bạn lọc thêm để thấy đủ.</p>
            )}
          </>
        ) : items.length === 0 ? (
          <p className="mt-4 text-muted">
            Không có trang {page}. <Link href={listHref(filters)} className="font-semibold text-ink underline underline-offset-4 hover:text-brand">Về trang đầu</Link>
          </p>
        ) : (
          <div>
            <ul className={`mt-6 ${CARD_GRID}`}>
              {items.map((item) => <ListingCard key={item.id} listing={item} />)}
            </ul>
            {totalPages > 1 && <Pagination page={page} totalPages={totalPages} filters={filters} />}
            {/* Nằm trong khung danh sách nên chỉ nổi trên thẻ phòng, không đè lên thanh tìm. Bộ lọc đang mở thì ẩn đi. */}
            <div className="bottom-bar pointer-events-none sticky bottom-5 z-20 mt-10 flex justify-center group-has-[[aria-controls=bo-loc][aria-expanded=true]]:hidden">
              <Link href={listHref({ ...filters, view: "ban_do" })} scroll={false} className="pointer-events-auto inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-6 font-semibold text-white shadow-lg hover:bg-black"><Icon name="map" className="size-5" />Hiện bản đồ</Link>
            </div>
          </div>
        )}
        <RecentlyViewed />
      </main>
      <HomeFooter />
    </>
  );
}

const CATEGORY_ICONS: Record<RoomType, IconName> = { room: "bed", mini_apartment: "building", dorm_bed: "bunk", whole_house: "home" };

/** Chọn nhanh một loại phòng. Muốn chọn nhiều loại cùng lúc thì dùng bộ lọc. */
function Categories({ filters }: { filters: ListingFilters }) {
  const choices = [
    { key: "all", icon: "grid" as IconName, label: "Tất cả", roomTypes: [] as RoomType[], isOn: filters.roomTypes.length === 0 },
    ...ROOM_TYPES.map((type) => ({ key: type, icon: CATEGORY_ICONS[type], label: roomTypeLabels[type], roomTypes: [type], isOn: filters.roomTypes.includes(type) })),
  ];
  return (
    <nav aria-label="Loại phòng" className="-mx-4 mt-6 border-b border-line sm:-mx-6">
      <ul className="flex gap-7 overflow-x-auto px-4 [scrollbar-width:none] sm:gap-10 md:justify-center">
        {choices.map(({ key, icon, label, roomTypes, isOn }) => (
          <li key={key} className="shrink-0">
            <Link href={listHref({ ...filters, roomTypes })} scroll={false} aria-current={isOn ? "true" : undefined} className="flex flex-col items-center gap-1.5 border-b-2 border-transparent px-1 pt-2 pb-3 text-sm font-medium text-muted hover:border-line hover:text-ink focus-visible:-outline-offset-3 aria-[current]:border-ink aria-[current]:text-ink">
              <Icon name={icon} className="size-6" />{label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function listHref(filters: ListingFilters, page = 1) {
  const query = toQuery(filters, page);
  return query ? `/?${query}` : "/";
}

function describeRange(min: number | undefined, max: number | undefined, format: (value: number) => string) {
  if (min === undefined) return `đến ${format(max ?? 0)}`;
  return max === undefined ? `từ ${format(min)}` : `${format(min)} đến ${format(max)}`;
}

function describe(group: FilterGroup, filters: ListingFilters, options: FilterOptions): string {
  switch (group) {
    case "area": return filters.area ?? "";
    case "street": return /^đường /iu.test(filters.street ?? "") ? (filters.street ?? "") : `Đường ${filters.street}`;
    case "school": {
      const name = options.schools.find((u) => u.code === filters.school)?.name ?? "trường đã chọn";
      return `Cách ${name} tối đa ${filters.radiusKm} km`;
    }
    case "bedrooms": return filters.bedrooms.map((n) => `${n} PN`).join(" hoặc ");
    case "rent": return `Giá ${describeRange(filters.minRent, filters.maxRent, formatMillion)}`;
    case "size": return `Diện tích ${describeRange(filters.minSize, filters.maxSize, formatSize)}`;
    case "roomTypes": return filters.roomTypes.map((type) => roomTypeLabels[type]).join(" hoặc ");
    case "kitchens":
      return filters.kitchens.map((code) => options.kitchens.find((k) => k.code === code)?.name ?? code).join(" hoặc ");
    case "amenities":
      return filters.amenities.map((code) => options.amenities.find((a) => a.code === code)?.name ?? code).join(", ");
  }
}

function NoResults({ filters, options, suggestions }: {
  filters: ListingFilters; options: FilterOptions; suggestions: { group: FilterGroup; total: number }[];
}) {
  const hasTips = suggestions.length > 0;
  return (
    <EmptyState icon="search" title="Chưa có phòng khớp hết các điều kiện">
      <p className="text-muted">{hasTips ? "Bạn thử bỏ bớt một điều kiện:" : "Bỏ một điều kiện vẫn chưa có phòng."}</p>
      {hasTips ? (
        <ul className="mt-1 flex flex-wrap justify-center gap-2">
          {suggestions.map(({ group, total }) => (
            <li key={group} className="min-w-0">
              <Link href={listHref(withoutGroup(filters, group))} className="inline-flex min-h-12 items-center rounded-3xl bg-tint px-5 py-2 font-semibold text-ink underline underline-offset-4 hover:text-brand">
                Bỏ “{describe(group, filters, options)}”: có {total} phòng
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Link href={listHref(activeGroups(filters).reduce(withoutGroup, filters))} className={primaryButton}>Xem tất cả phòng</Link>
      )}
    </EmptyState>
  );
}

function Pagination({ page, totalPages, filters }: { page: number; totalPages: number; filters: ListingFilters }) {
  const linkClass = "rounded-full border border-line bg-white px-5 py-3 font-semibold hover:border-ink";
  return (
    <nav aria-label="Phân trang" className="mt-10 grid grid-cols-3 items-center">
      <div>{page > 1 && <Link href={listHref(filters, page - 1)} rel="prev" className={linkClass}>Trước</Link>}</div>
      <p className="text-center text-sm text-muted">Trang {page} / {totalPages}</p>
      <div className="text-right">
        {page < totalPages && <Link href={listHref(filters, page + 1)} rel="next" className={linkClass}>Sau</Link>}
      </div>
    </nav>
  );
}
