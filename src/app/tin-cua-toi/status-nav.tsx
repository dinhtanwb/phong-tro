import type { ListingStatus } from "@/core/listings/types";
import { listingStatusLabels } from "../labels";
import { PillNav } from "../page-shell";
import { countByStatus } from "./status-filter";

export function StatusNav({ listings, selected }: { listings: readonly { status: ListingStatus }[]; selected: ListingStatus | undefined }) {
  const counts = countByStatus(listings);
  // Chỉ có một trạng thái thì lọc cũng như không.
  if (counts.length < 2 && selected === undefined) return null;
  const items = [
    { status: undefined, label: "Tất cả", total: listings.length, href: "/tin-cua-toi" },
    ...counts.map(({ status, total }) => ({ status, label: listingStatusLabels[status], total, href: `/tin-cua-toi?trang_thai=${status}` })),
  ];
  return <PillNav label="Lọc tin theo trạng thái" items={items.map(({ status, label, total, href }) => ({ href, text: `${label} (${total})`, isOn: status === selected }))} />;
}
