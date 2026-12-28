import Link from "next/link";
import { getFilterOptions, type FilterOptions } from "@/core/listings/get-filter-options";
import { getListingPage, parsePage, type ListingCardData } from "@/core/listings/get-listing-page";
import {
  activeGroups, NO_FILTERS, parseFilters, toQuery, withoutGroup, type FilterGroup, type ListingFilters,
} from "@/core/listings/listing-filters";
import { getContainer } from "@/server/container";
import { FilterForm } from "./filter-form";
import { formatMillion, formatSize, formatVnd, roomTypeLabels } from "./labels";

// Không dựng trang lúc build: dữ liệu phải luôn mới, và CI build không có DATABASE_URL.
export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const [{ total, page, totalPages, items, suggestions }, options] = await Promise.all([
    getListingPage(getContainer(), { page: parsePage(params.trang), filters }),
    getFilterOptions(getContainer()),
  ]);
  const groups = activeGroups(filters);
  const isFiltered = groups.length > 0;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">Tìm phòng trọ tại TP.HCM</h1>
      <p className="mt-3 text-muted">Phòng quanh các trường đại học, cho sinh viên và người đi làm.</p>

      <FilterForm filters={filters} options={options} total={total} />

      <h2 id="ket-qua" className="mt-10 scroll-mt-4 text-xl font-semibold">
        {isFiltered ? `${total} phòng phù hợp` : `${total} phòng đang hiển thị`}
      </h2>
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
            <Link href={listHref({ ...NO_FILTERS, sort: filters.sort })} scroll={false} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-brand hover:underline">
              Xóa hết
            </Link>
          </li>
        </ul>
      )}

      {total === 0 ? (
        isFiltered ? (
          <NoResults filters={filters} options={options} suggestions={suggestions} />
        ) : (
          <p className="mt-4 text-muted">Chưa có phòng nào đang hiển thị.</p>
        )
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
    </main>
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
        <Link href={listHref({ ...NO_FILTERS, sort: filters.sort })} className="font-semibold text-brand underline">Xem tất cả phòng</Link>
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

function ListingCard({ listing }: { listing: ListingCardData }) {
  return (
    <li className="group relative">
      <div className="aspect-[4/3] overflow-hidden rounded-lg bg-line">
        {listing.coverImageUrl && (
          // Ảnh mẫu là SVG nhỏ, không cần bộ tối ưu ảnh.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.coverImageUrl} alt="" loading="lazy" className="size-full object-cover" />
        )}
      </div>
      <p className="mt-3 text-lg font-bold">
        {formatVnd(listing.monthlyRent)}
        <span className="text-sm font-normal text-muted">/tháng</span>
      </p>
      <h3 className="mt-1 font-medium group-hover:underline">
        {/* Lớp after phủ kín thẻ để bấm vào đâu cũng mở được phòng. */}
        <Link href={`/phong/${listing.id}`} className="after:absolute after:inset-0">{listing.title}</Link>
      </h3>
      <p className="mt-1 text-sm text-muted">
        {roomTypeLabels[listing.roomType]}, {listing.bedrooms} phòng ngủ, {formatSize(listing.areaSqm)}
      </p>
      <p className="text-sm text-muted">{listing.street}, {listing.ward} ({listing.legacyArea} cũ)</p>
      {listing.isVerified && <p className="mt-1 text-sm font-semibold text-brand">Đã xác minh</p>}
    </li>
  );
}
