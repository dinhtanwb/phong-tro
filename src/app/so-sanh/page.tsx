import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, primaryButton } from "../empty-state";
import { bestOf, COMPARE_USAGE, compareListings, MIN_COMPARE, type ComparedListing } from "@/core/listings/compare-listings";
import { FEE_TYPES } from "@/core/listings/fees";
import { getContainer } from "@/server/container";
import { feeLabels, feeUnitLabels, formatSize, formatVnd, formatWard, roomTypeLabels } from "../labels";
import { BackLink, PageHeader } from "../page-shell";
import { Photo } from "../photo";

export const metadata: Metadata = { title: "So sánh phòng | Phòng trọ TP.HCM" };

type Row = { label: string; hint?: string; cells: React.ReactNode[]; best?: number[]; bestText?: string };

function rowsOf(items: ComparedListing[]): Row[] {
  const money = (label: string, values: number[], hint?: string): Row => ({ label, hint, cells: values.map(formatVnd), best: bestOf(values, "low"), bestText: "Thấp nhất" });
  const { kwh, m3 } = COMPARE_USAGE;
  // Phòng thiếu một loại phí mà phòng khác có thì tổng chưa so được, nên không nêu phòng nào thấp nhất.
  const feeTypes = FEE_TYPES.filter((type) => items.some(({ fees }) => fees.some((fee) => fee.type === type)));
  const isFair = items.every(({ fees }) => fees.length === feeTypes.length);
  const total = money(
    "Ước tính mỗi tháng", items.map(({ monthlyTotal }) => monthlyTotal),
    `Tiền phòng và các phí, tính cho 1 người, ${kwh} kWh điện, ${m3} m³ nước, 1 xe.${isFair ? "" : " Có phòng chưa ghi đủ các phí nên tổng có thể thiếu."}`,
  );
  const sizes = items.map(({ areaSqm }) => areaSqm);
  return [
    money("Tiền phòng", items.map(({ monthlyRent }) => monthlyRent)),
    isFair ? total : { ...total, best: [] },
    money("Tiền cần có khi dọn vào", items.map(({ moveIn }) => moveIn), "Gồm tháng đầu và tiền cọc."),
    { label: "Diện tích", cells: sizes.map(formatSize), best: bestOf(sizes, "high"), bestText: "Rộng nhất" },
    { label: "Loại phòng", cells: items.map(({ roomType }) => roomTypeLabels[roomType]) },
    { label: "Phòng ngủ", cells: items.map(({ bedrooms }) => bedrooms) },
    { label: "Số người tối đa", cells: items.map(({ maxOccupants }) => `${maxOccupants} người`) },
    ...feeTypes.map((type): Row => ({
      label: feeLabels[type],
      cells: items.map(({ fees }) => {
        const fee = fees.find((each) => each.type === type);
        return !fee ? "Chưa ghi" : fee.amount === 0 ? "Miễn phí" : `${formatVnd(fee.amount)}${feeUnitLabels[fee.unit]}`;
      }),
    })),
    { label: "Tiện ích", cells: items.map(({ id, amenities }) => (amenities.length ? <ul key={id} className="grid gap-1">{amenities.map((name) => <li key={name}>{name}</li>)}</ul> : "Chưa ghi")) },
    { label: "Địa chỉ", cells: items.map((item) => `${item.street}, ${formatWard(item)}`) },
    { label: "Xác minh", cells: items.map(({ isVerified }) => (isVerified ? "Đã xác minh" : "Chưa xác minh")) },
  ];
}

/** Ai có link cũng xem được, vì chỉ gồm thông tin công khai. */
export default async function ComparePage({ searchParams }: PageProps<"/so-sanh">) {
  const ids = [(await searchParams).id ?? []].flat();
  const { items, missing } = await compareListings(getContainer(), ids);
  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      {items.length >= MIN_COMPARE && <BackLink href="/tin-da-luu">Về Tin đã lưu</BackLink>}
      <PageHeader title="So sánh phòng" />
      {missing > 0 && <p className="mt-2 text-muted">Có {missing} phòng không còn hiển thị nên không so sánh được.</p>}
      {items.length < MIN_COMPARE ? (
        <EmptyState icon="compare" title={`Cần ít nhất ${MIN_COMPARE} phòng để so sánh`}>
          <p className="text-muted">Bạn chọn phòng ở trang Tin đã lưu.</p>
          <Link href="/tin-da-luu" className={primaryButton}>Chọn phòng</Link>
        </EmptyState>
      ) : (
        <table className="mt-6 w-full table-fixed border-collapse text-sm sm:text-base">
          <caption className="sr-only">So sánh {items.length} phòng, mỗi cột là một phòng</caption>
          <thead>
            <tr>
              {items.map(({ id, title, imageUrls }) => (
                <th key={id} scope="col" className="p-1 text-left align-top sm:p-3">
                  {imageUrls[0] && <Photo src={imageUrls[0]} alt="" sizes="(min-width: 896px) 380px, 50vw" className="aspect-square w-full rounded-2xl bg-line object-cover" />}
                  <Link href={`/phong/${id}`} className="mt-2 block break-words font-semibold text-ink underline underline-offset-4 hover:text-brand">{title}</Link>
                </th>
              ))}
            </tr>
          </thead>
          {/* Tên mục nằm riêng một dòng, để ba cột vẫn đủ chỗ trên điện thoại. */}
          {rowsOf(items).map(({ label, hint, cells, best = [], bestText }) => (
            <tbody key={label} className="border-t border-line">
              <tr>
                <th scope="rowgroup" colSpan={items.length} className="px-1 pt-3 text-left font-normal text-muted sm:px-3">{label}{hint && <span className="block text-xs">{hint}</span>}</th>
              </tr>
              <tr>
                {cells.map((cell, i) => (
                  <td key={items[i]!.id} className={`break-words px-1 pt-1 pb-3 align-top sm:px-3 ${best.includes(i) ? "font-bold text-brand" : "font-medium"}`}>
                    {cell}{best.includes(i) && <span className="block text-xs font-semibold">{bestText}</span>}
                  </td>
                ))}
              </tr>
            </tbody>
          ))}
        </table>
      )}
    </main>
  );
}
