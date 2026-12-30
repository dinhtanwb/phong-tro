import Link from "next/link";
import { getFilterOptions, type FilterOptions } from "@/core/listings/get-filter-options";
import { getListingMap, MAP_LIMIT } from "@/core/listings/get-listing-map";
import { getListingPage, parsePage } from "@/core/listings/get-listing-page";
import {
  activeGroups, parseFilters, toQuery, VIEWS, withoutGroup, type FilterGroup, type ListingFilters,
} from "@/core/listings/listing-filters";
import { savedQueryOf } from "@/core/listings/saved-filters";
import { getContainer } from "@/server/container";
import { FilterForm } from "../filter-form";
import { formatMillion, formatSize, roomTypeLabels, viewLabels } from "../labels";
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
  const withoutFilters = groups.reduce(withoutGroup, filters);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <h1 className="max-w-2xl text-2xl font-bold tracking-tight text-balance sm:text-4xl">Tìm phòng trọ tại TP.HCM</h1>
      <p className="mt-2 text-muted">Phòng quanh các trường đại học, cho sinh viên và người đi làm.</p>

      <RememberList href={listHref(filters, page)} />
      <FilterForm filters={filters} options={options} total={total} />

      <div id="ket-qua" className="mt-6 flex scroll-mt-4 sm:mt-8 flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold sm:text-xl">{total} phòng{isFiltered && " phù hợp"}</h2>
        <ViewSwitch filters={filters} />
      </div>
      {isFiltered && (
        <ul aria-label="Điều kiện đang lọc" className="mt-3 flex flex-wrap gap-2">
          {groups.map((group) => (
            <li key={group}>
              <Link
                href={listHref(withoutGroup(filters, group))}
                scroll={false}
                aria-label={`Bỏ điều kiện: ${describe(group, filters, options)}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm hover:border-brand"
              >
                {describe(group, filters, options)} <span aria-hidden className="text-muted">✕</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={listHref(withoutFilters)} scroll={false} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-brand hover:underline">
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
      ) : filters.view === "ban_do" ? (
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
          Không có trang {page}. <Link href={listHref(filters)} className="font-semibold text-brand underline">Về trang đầu</Link>
        </p>
      ) : (
        <>
          <ul className="mt-5 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => <ListingCard key={item.id} listing={item} />)}
          </ul>
          {totalPages > 1 && <Pagination page={page} totalPages={totalPages} filters={filters} />}
        </>
      )}

      <RecentlyViewed />
    </main>
  );
}

function ViewSwitch({ filters }: { filters: ListingFilters }) {
  return (
    <nav aria-label="Cách xem kết quả" className="flex rounded-lg border border-line bg-white p-1">
      {VIEWS.map((view) => (
        <Link
          key={view} href={listHref({ ...filters, view })} scroll={false} aria-current={view === filters.view ? "true" : undefined}
          className="inline-flex min-h-10 items-center rounded-md px-3 font-semibold text-brand aria-[current]:bg-brand aria-[current]:text-white"
        >
          {viewLabels[view]}
        </Link>
      ))}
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
  if (suggestions.length === 0) {
    return (
      <p className="mt-6">
        Bỏ một điều kiện vẫn chưa có phòng.{" "}
        <Link href={listHref(activeGroups(filters).reduce(withoutGroup, filters))} className="font-semibold text-brand underline">Xem tất cả phòng</Link>
      </p>
    );
  }
  return (
    <div className="mt-6">
      <p>Không có phòng nào khớp hết các điều kiện. Bạn thử bỏ bớt:</p>
      <ul className="mt-2">
        {suggestions.map(({ group, total }) => (
          <li key={group}>
            <Link href={listHref(withoutGroup(filters, group))} className="inline-block py-2 font-semibold text-brand underline">
              Bỏ “{describe(group, filters, options)}”: có {total} phòng
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Pagination({ page, totalPages, filters }: { page: number; totalPages: number; filters: ListingFilters }) {
  const linkClass = "rounded-lg border border-line bg-white px-4 py-3 font-semibold text-brand hover:border-brand";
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
