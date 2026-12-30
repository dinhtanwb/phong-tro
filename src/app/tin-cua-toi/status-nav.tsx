import Link from "next/link";
import type { ListingStatus } from "@/core/listings/types";
import { listingStatusLabels } from "../labels";
import { countByStatus } from "./status-filter";

export function StatusNav({ listings, selected }: { listings: readonly { status: ListingStatus }[]; selected: ListingStatus | undefined }) {
  const counts = countByStatus(listings);
  // Chỉ có một trạng thái thì lọc cũng như không.
  if (counts.length < 2 && selected === undefined) return null;
  const items = [
    { status: undefined, label: "Tất cả", total: listings.length, href: "/tin-cua-toi" },
    ...counts.map(({ status, total }) => ({ status, label: listingStatusLabels[status], total, href: `/tin-cua-toi?trang_thai=${status}` })),
  ];
  return (
    // Điện thoại thì vuốt ngang cho gọn.
    <nav aria-label="Lọc tin theo trạng thái" className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 py-1 sm:flex-wrap">
      {items.map(({ status, label, total, href }) => (
        <Link
          key={href} href={href} aria-current={status === selected ? "page" : undefined}
          className={`inline-flex min-h-12 shrink-0 items-center rounded-full border px-4 text-sm font-medium ${status === selected ? "border-brand bg-brand text-white" : "border-line bg-white hover:text-brand"}`}
        >
          {label} ({total})
        </Link>
      ))}
    </nav>
  );
}
