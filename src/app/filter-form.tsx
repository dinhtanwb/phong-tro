"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { FilterOptions } from "@/core/listings/get-filter-options";
import { BEDROOM_CHOICES, RADIUS_CHOICES, SORTS, toQuery, withSchool, type ListingFilters } from "@/core/listings/listing-filters";
import { groupSchools } from "@/core/listings/schools-by-area";
import { groupStreets } from "@/core/listings/streets";
import { ROOM_TYPES } from "@/core/listings/types";
import { withArea, withStreet } from "@/core/listings/with-area";
import { Icon } from "./icons";
import { formatMillion, formatSize, roomTypeLabels, schoolTypeLabels, sortLabels } from "./labels";
import { RangeSlider } from "./range-slider";
import { searchPill, segment, segmentLabel, segmentSelect } from "./search-styles";
import { useCloseDetails } from "./use-close-details";

/** Chờ người dùng dừng tay rồi mới lọc, để kéo thanh trượt không gửi hàng chục yêu cầu. */
const APPLY_DELAY_MS = 300;

/**
 * Lưu điều kiện người dùng đang chọn và tự áp dụng lên URL.
 * filters là điều kiện của kết quả đang hiện, có thể đến sau điều kiện đang chọn một nhịp.
 */
function useAutoApply(filters: ListingFilters) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState(filters);
  const query = toQuery(filters);
  const [shown, setShown] = useState(query);
  const [sent, setSent] = useState<string[]>([]);

  if (query !== shown) {
    setShown(query);
    const index = sent.indexOf(query);
    if (index >= 0) {
      // Kết quả của chính form này: giữ nguyên phần người dùng có thể đã chọn tiếp.
      setSent(sent.slice(index + 1));
    } else {
      // URL đổi từ nơi khác (nút ✕, Back): form phải theo URL.
      setSent([]);
      setDraft(filters);
    }
  } else if (!isPending && sent.length > 0) {
    setSent([]);
  }

  const draftQuery = toQuery(draft);
  const target = sent.at(-1) ?? shown;
  useEffect(() => {
    if (draftQuery === target) return;
    const timer = setTimeout(() => {
      setSent((previous) => [...previous, draftQuery]);
      // replace: mỗi lần chỉnh bộ lọc không thêm một bước vào nút Back.
      startTransition(() => router.replace(draftQuery ? `/?${draftQuery}` : "/", { scroll: false }));
    }, APPLY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draftQuery, target, router]);

  return {
    draft,
    update: (change: Partial<ListingFilters>) => setDraft((current) => ({ ...current, ...change })),
    isUpdating: isPending || draftQuery !== shown,
  };
}

const pill = "inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-5 font-medium hover:border-ink";

/**
 * Thanh tìm nhanh, hàng loại phòng, rồi tới dòng kết quả có nút mở bộ lọc đầy đủ.
 * `categories`, `heading` và `viewLink` dựng sẵn trên máy chủ rồi truyền vào, để trình duyệt không phải tải thêm mã.
 */
export function FilterForm({ filters, options, total, categories, heading, viewLink }: {
  filters: ListingFilters; options: FilterOptions; total: number; categories: React.ReactNode; heading: React.ReactNode; viewLink: React.ReactNode;
}) {
  const { draft, update, isUpdating } = useAutoApply(filters);

  const isListed = options.areaGroups.some(({ areas }) => areas.some(({ name }) => name === draft.area));
  const streetGroups = groupStreets(options.streets, draft);
  const isStreetListed = streetGroups.some(({ streets }) => streets.some(({ name }) => name === draft.street));
  const schoolGroups = groupSchools(options.schools, draft);
  // Đường chưa có phòng và trường dưới cao đẳng chỉ có sau khi máy chủ trả về khu vực vừa chọn.
  const isLoadingArea = draft.area !== undefined && draft.area !== options.loadedArea;
  const isLoadingSchools = isLoadingArea || (draft.area === undefined && draft.street !== undefined && draft.street !== options.loadedStreet);

  const [showsAll, setShowsAll] = useState(false);
  const moreCount = draft.roomTypes.length + draft.kitchens.length + draft.amenities.length + draft.bedrooms.length
    + [draft.street, draft.minSize ?? draft.maxSize].filter((value) => value !== undefined).length;
  const rentMenu = useRef<HTMLDetailsElement>(null);
  const { onBlur } = useCloseDetails(rentMenu);
  const showResults = () => document.getElementById("ket-qua")?.scrollIntoView();

  return (
    <form action="/" onSubmit={(event) => { event.preventDefault(); showResults(); }} aria-label="Lọc phòng">
      {/* z cao hơn thẻ phòng và bản đồ, vì khung kéo giá mở đè lên phần bên dưới. */}
      <div className={`relative z-30 mx-auto ${searchPill}`}>
        <label className={segment}>
          <span className={segmentLabel}>Khu vực</span>
          <select name="khu_vuc" value={draft.area ?? ""} onChange={(event) => update(withArea(draft, event.target.value || undefined, options))} className={segmentSelect}>
            <option value="">Tất cả khu vực</option>
            {draft.area && !isListed && <option value={draft.area}>{draft.area}</option>}
            {options.areaGroups.map(({ label, areas }) => (
              <optgroup key={label} label={label}>
                {areas.map(({ name, total }) => (
                  <option key={name} value={name}>{total > 0 ? `${name} (${total} phòng)` : name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <Divider />
        <details ref={rentMenu} onBlur={onBlur} className="min-w-0 sm:relative sm:flex-1">
          <summary className={`${segment} block cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
            <span className={segmentLabel}>Giá mỗi tháng</span>
            <span className="flex h-7 items-center justify-between gap-2 text-[0.9375rem] text-muted"><span className="truncate">{describeRent(draft)}</span><Icon name="down" className="mr-2.5 size-5 text-ink" /></span>
          </summary>
          <div className="px-4 pb-2 sm:absolute sm:top-[calc(100%+1rem)] sm:left-1/2 sm:w-96 sm:-translate-x-1/2 sm:rounded-3xl sm:border sm:border-line sm:bg-white sm:p-6 sm:shadow-xl">
            <RangeSlider
          label="Giá mỗi tháng" lowLabel="Giá thấp nhất" highLabel="Giá cao nhất" lowName="gia_tu" highName="gia_den"
          min={draft.minRent} max={draft.maxRent} onChange={(minRent, maxRent) => update({ minRent, maxRent })}
          step={500_000} scaleMax={15_000_000} minGap={1_500_000} format={formatMillion}
        />
          </div>
        </details>
        <Divider />
        <label className={segment}>
          <span className={segmentLabel}>Gần trường</span>
          <select name="truong" disabled={schoolGroups.length === 0} value={draft.school ?? ""} onChange={(event) => update(withSchool(draft, event.target.value || undefined))} className={segmentSelect}>
            <option value="">
              {isLoadingSchools
                ? "Đang tải danh sách trường…"
                : schoolGroups.length > 0
                  ? "Không chọn trường"
                  : draft.street !== undefined ? "Đường này chưa có trường" : "Khu vực này chưa có trường"}
            </option>
            {schoolGroups.map(({ ward, type, schools }) => (
              <optgroup key={`${ward} ${type}`} label={type === null ? ward : ward === draft.area ? schoolTypeLabels[type] : `${ward}, ${schoolTypeLabels[type]}`}>
                {schools.map(({ code, name, campus }) => <option key={code} value={code}>{campus ? `${name} (${campus})` : name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <button className="mt-1 inline-flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand px-7 font-semibold text-white sm:mt-0"><Icon name="search" className="size-5" />Tìm</button>
      </div>
      <div className="mt-3 flex min-h-6 flex-wrap items-center justify-center gap-x-3 text-center text-sm text-muted">
        {draft.school && (
          <label className="inline-flex items-center gap-2 font-medium text-ink">
            Cách trường tối đa
            <select name="ban_kinh" value={draft.radiusKm} onChange={(event) => update({ radiusKm: Number(event.target.value) })} className="h-11 rounded-full border border-line bg-white px-4">
              {RADIUS_CHOICES.map((km) => <option key={km} value={km}>{km} km</option>)}
            </select>
          </label>
        )}
        <p className="text-xs sm:text-sm">
          {draft.area === undefined && draft.street === undefined && <span className="block sm:inline">Chọn khu vực để thấy cả trường phổ thông. </span>}
          <span className="block sm:inline">Dữ liệu trường: © OpenStreetMap</span>
        </p>
      </div>

      {categories}

      <div id="ket-qua" className="mt-6 flex scroll-mt-4 flex-wrap items-center gap-x-4 gap-y-3 sm:mt-8">
        {heading}
        <p role="status" className={isUpdating ? "text-muted" : "sr-only"}>{isUpdating ? "Đang cập nhật…" : `Có ${total} phòng`}</p>
        <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
          <button type="button" aria-expanded={showsAll} aria-controls="bo-loc" onClick={() => setShowsAll(!showsAll)} className={`${pill} aria-expanded:border-ink`}>
            <Icon name="filter" className="size-5" />Bộ lọc{moreCount > 0 && ` (${moreCount})`}
          </button>
          <label className="min-w-0">
            <span className="sr-only">Sắp xếp</span>
            <select
            name="sap_xep" value={draft.sort}
            onChange={(event) => update({ sort: SORTS.find((sort) => sort === event.target.value) })}
            className="h-12 w-full cursor-pointer rounded-full border border-line bg-white px-5 font-medium"
          >
            {SORTS.filter((sort) => sort !== "gan_truong" || draft.school).map((sort) => <option key={sort} value={sort}>{sortLabels[sort]}</option>)}
          </select>
          </label>
          {viewLink}
        </div>
      </div>

      {/* Ẩn bằng CSS chứ không bỏ hẳn, để điều kiện đang chọn vẫn được gửi đi khi JavaScript chưa chạy. */}
      <div id="bo-loc" className={`mt-4 gap-x-10 gap-y-7 rounded-3xl border border-line p-5 sm:grid-cols-2 sm:p-8 ${showsAll ? "grid" : "hidden"}`}>
        <label className="min-w-0 text-sm font-medium">
          Tên đường
          <select
            name="duong" disabled={streetGroups.length === 0 && draft.street === undefined}
            value={draft.street ?? ""} onChange={(event) => update(withStreet(draft, event.target.value || undefined, options))}
            className="mt-1 h-12 w-full rounded-lg border border-line bg-white px-3 text-base text-ink disabled:bg-paper disabled:text-muted disabled:opacity-100"
          >
            <option value="">
              {isLoadingArea ? "Đang tải tên đường…" : streetGroups.length > 0 ? "Tất cả các đường" : "Chưa có tên đường ở khu vực này"}
            </option>
            {draft.street !== undefined && !isStreetListed && <option value={draft.street}>{draft.street}</option>}
            {streetGroups.map(({ label, streets }) => (
              <optgroup key={label} label={label}>
                {streets.map(({ name, total }) => <option key={name} value={name}>{total > 0 ? `${name} (${total} phòng)` : name}</option>)}
              </optgroup>
            ))}
          </select>
          {draft.area === undefined && <span className="mt-1 block font-normal text-muted">Chọn khu vực để thấy mọi tên đường ở đó.</span>}
        </label>
        <RangeSlider
          label="Diện tích" lowLabel="Diện tích nhỏ nhất" highLabel="Diện tích lớn nhất" lowName="dt_tu" highName="dt_den"
          min={draft.minSize} max={draft.maxSize} onChange={(minSize, maxSize) => update({ minSize, maxSize })}
          step={5} scaleMax={80} minGap={10} format={formatSize}
        />
        <Checkboxes
          inline legend="Số phòng ngủ" name="pn" selected={draft.bedrooms} onChange={(bedrooms) => update({ bedrooms })}
          choices={BEDROOM_CHOICES.map((n) => ({ value: n, label: `${n} PN` }))}
        />
        <Checkboxes
            legend="Loại phòng" name="loai" selected={draft.roomTypes} onChange={(roomTypes) => update({ roomTypes })}
            choices={ROOM_TYPES.map((type) => ({ value: type, label: roomTypeLabels[type] }))}
          />
          <Checkboxes
            legend="Bếp" name="bep" selected={draft.kitchens} onChange={(kitchens) => update({ kitchens })}
            choices={options.kitchens.map(({ code, name }) => ({ value: code, label: name }))}
          />
          <Checkboxes
            legend="Tiện ích (có đủ)" name="tien_ich" selected={draft.amenities} onChange={(amenities) => update({ amenities })}
            choices={options.amenities.map(({ code, name }) => ({ value: code, label: name }))}
          />
        <button type="button" onClick={() => { setShowsAll(false); showResults(); }} className="min-h-12 cursor-pointer rounded-lg bg-ink px-6 font-semibold text-white sm:col-span-2 sm:justify-self-end">
          {isUpdating ? "Đang cập nhật…" : `Xem ${total} phòng`}
        </button>
      </div>
    </form>
  );
}

const Divider = () => <span aria-hidden className="mx-4 h-px bg-line sm:mx-0 sm:h-8 sm:w-px" />;

function describeRent({ minRent, maxRent }: ListingFilters) {
  if (minRent === undefined) return maxRent === undefined ? "Bất kỳ" : `Đến ${formatMillion(maxRent)}`;
  return maxRent === undefined ? `Từ ${formatMillion(minRent)}` : `${formatMillion(minRent)} đến ${formatMillion(maxRent)}`;
}

function Checkboxes<Value extends string | number>({ legend, name, selected, choices, onChange, inline = false }: {
  legend: string;
  name: string;
  selected: Value[];
  choices: { value: Value; label: string }[];
  onChange: (selected: Value[]) => void;
  inline?: boolean;
}) {
  // Giữ thứ tự của choices, để cùng một lựa chọn luôn ra cùng một URL.
  const toggle = (value: Value, checked: boolean) =>
    onChange(choices.map((c) => c.value).filter((v) => (v === value ? checked : selected.includes(v))));
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className={`mt-2 gap-2 sm:flex sm:flex-wrap ${inline ? "flex flex-wrap" : "grid grid-cols-2"}`}>
        {choices.map(({ value, label }) => (
          <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-sm font-medium hover:border-ink has-checked:border-ink has-checked:bg-paper">
            <input
              type="checkbox" name={name} value={value} checked={selected.includes(value)}
              onChange={(event) => toggle(value, event.target.checked)} className="size-4 shrink-0 accent-brand"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
