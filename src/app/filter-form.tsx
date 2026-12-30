"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { FilterOptions } from "@/core/listings/get-filter-options";
import { BEDROOM_CHOICES, RADIUS_CHOICES, SORTS, toQuery, withSchool, type ListingFilters } from "@/core/listings/listing-filters";
import { groupSchools } from "@/core/listings/schools-by-area";
import { groupStreets } from "@/core/listings/streets";
import { ROOM_TYPES } from "@/core/listings/types";
import { withArea, withStreet } from "@/core/listings/with-area";
import { formatMillion, formatSize, roomTypeLabels, schoolTypeLabels, sortLabels } from "./labels";
import { RangeSlider } from "./range-slider";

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

export function FilterForm({ filters, options, total }: { filters: ListingFilters; options: FilterOptions; total: number }) {
  const { draft, update, isUpdating } = useAutoApply(filters);

  const isListed = options.areaGroups.some(({ areas }) => areas.some(({ name }) => name === draft.area));
  const streetGroups = groupStreets(options.streets, draft);
  const isStreetListed = streetGroups.some(({ streets }) => streets.some(({ name }) => name === draft.street));
  const schoolGroups = groupSchools(options.schools, draft);
  // Đường chưa có phòng và trường dưới cao đẳng chỉ có sau khi máy chủ trả về khu vực vừa chọn.
  const isLoadingArea = draft.area !== undefined && draft.area !== options.loadedArea;
  const isLoadingSchools = isLoadingArea || (draft.area === undefined && draft.street !== undefined && draft.street !== options.loadedStreet);
  const moreCount = draft.roomTypes.length + draft.kitchens.length + draft.amenities.length;

  // Trên điện thoại chỉ hiện sẵn khu vực và giá, để thấy phòng ngay mà không phải cuộn qua cả bộ lọc.
  const [showsAll, setShowsAll] = useState(false);
  const extra = showsAll ? "contents" : "hidden sm:contents";
  const hiddenCount = moreCount + draft.bedrooms.length + [draft.street, draft.school, draft.minSize ?? draft.maxSize].filter((value) => value !== undefined).length;

  return (
    <form
      action="/" onSubmit={(event) => event.preventDefault()} aria-label="Lọc phòng"
      className="mt-5 rounded-lg border border-line bg-white p-4 sm:mt-6 sm:p-5"
    >
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-6 lg:grid-cols-3">
        <label className="min-w-0 text-sm font-medium">
          Khu vực
          <select
            name="khu_vuc" value={draft.area ?? ""} onChange={(event) => update(withArea(draft, event.target.value || undefined, options))}
            className="mt-1 h-12 w-full rounded-lg border border-line bg-white px-3 text-base text-ink"
          >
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
        <div className={extra}>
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
        <label className="min-w-0 text-sm font-medium">
          Gần trường
          <select
            name="truong" disabled={schoolGroups.length === 0} value={draft.school ?? ""} onChange={(event) => update(withSchool(draft, event.target.value || undefined))}
            className="mt-1 h-12 w-full rounded-lg border border-line bg-white px-3 text-base text-ink disabled:bg-paper disabled:text-muted disabled:opacity-100"
          >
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
          <span className="mt-1 block font-normal text-muted">
            {draft.area === undefined && draft.street === undefined && "Chọn khu vực để thấy cả trường phổ thông. "}Dữ liệu: © OpenStreetMap
          </span>
        </label>
        {draft.school && (
          <label className="min-w-0 text-sm font-medium">
            Cách trường tối đa
            <select
              name="ban_kinh" value={draft.radiusKm} onChange={(event) => update({ radiusKm: Number(event.target.value) })}
              className="mt-1 h-12 w-full rounded-lg border border-line bg-white px-3 text-base text-ink"
            >
              {RADIUS_CHOICES.map((km) => <option key={km} value={km}>{km} km</option>)}
            </select>
          </label>
        )}
        </div>
        <RangeSlider
          label="Giá mỗi tháng" lowLabel="Giá thấp nhất" highLabel="Giá cao nhất" lowName="gia_tu" highName="gia_den"
          min={draft.minRent} max={draft.maxRent} onChange={(minRent, maxRent) => update({ minRent, maxRent })}
          step={500_000} scaleMax={15_000_000} minGap={1_500_000} format={formatMillion}
        />
        <div className={extra}>
        <RangeSlider
          label="Diện tích" lowLabel="Diện tích nhỏ nhất" highLabel="Diện tích lớn nhất" lowName="dt_tu" highName="dt_den"
          min={draft.minSize} max={draft.maxSize} onChange={(minSize, maxSize) => update({ minSize, maxSize })}
          step={5} scaleMax={80} minGap={10} format={formatSize}
        />
        <Checkboxes
          inline legend="Số phòng ngủ" name="pn" selected={draft.bedrooms} onChange={(bedrooms) => update({ bedrooms })}
          choices={BEDROOM_CHOICES.map((n) => ({ value: n, label: `${n} PN` }))}
        />
        </div>
      </div>

      <details className={`mt-3 sm:block ${showsAll ? "" : "hidden"}`}>
        <summary className="w-fit cursor-pointer py-3 font-semibold text-brand">
          Thêm điều kiện{moreCount > 0 && ` (${moreCount})`}
        </summary>
        <div className="grid gap-6 pt-2 pb-3">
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
        </div>
      </details>

      <div className="mt-2 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button" aria-expanded={showsAll} onClick={() => setShowsAll(!showsAll)}
          className="min-h-12 cursor-pointer font-semibold text-brand underline sm:hidden"
        >
          {showsAll ? "Thu gọn bộ lọc" : `Thêm bộ lọc${hiddenCount > 0 ? ` (${hiddenCount})` : ""}`}
        </button>
        {/* Trên điện thoại, số phòng đã có ở tiêu đề kết quả ngay bên dưới, nên chỉ hiện khi bộ lọc đang mở dài. */}
        <p role="status" className={`text-muted ${showsAll || isUpdating ? "" : "sr-only sm:not-sr-only"}`}>{isUpdating ? "Đang cập nhật…" : `Có ${total} phòng`}</p>
        {showsAll && total > 0 && !isUpdating && (
          <Link href="#ket-qua" className="py-2 font-semibold text-brand underline sm:hidden">Xem kết quả</Link>
        )}
        <label className="ml-auto flex items-center gap-3 text-sm font-medium">
          <span className="sr-only sm:not-sr-only">Sắp xếp</span>
          <select
            name="sap_xep" value={draft.sort}
            onChange={(event) => update({ sort: SORTS.find((sort) => sort === event.target.value) })}
            className="h-12 flex-1 rounded-lg border border-line bg-white px-3 text-base text-ink"
          >
            {SORTS.filter((sort) => sort !== "gan_truong" || draft.school).map((sort) => <option key={sort} value={sort}>{sortLabels[sort]}</option>)}
          </select>
        </label>
      </div>
      <noscript>
        <button className="mt-2 h-12 rounded-lg bg-brand px-6 font-semibold text-white">Lọc phòng</button>
      </noscript>
    </form>
  );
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
      <div className={`mt-1 gap-x-5 sm:flex sm:flex-wrap ${inline ? "flex" : "grid grid-cols-2"}`}>
        {choices.map(({ value, label }) => (
          <label key={value} className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox" name={name} value={value} checked={selected.includes(value)}
              onChange={(event) => toggle(value, event.target.checked)} className="size-5 shrink-0 accent-brand"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
