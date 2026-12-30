import Link from "next/link";
import type { ListingStatus } from "@/core/listings/types";
import { Icon } from "./icons";
import { formatDate, formatVnd } from "./labels";
import { Photo } from "./photo";
import { StatusBadge } from "./status-badge";

export interface ListingRowData {
  id: string; href: string; title: string; monthlyRent: number; street: string; ward: string; landlordName: string; createdAt: Date; imageUrl: string | null; status: ListingStatus;
}

/** Danh sách tin ở các trang của admin. */
export function ListingRows({ items }: { items: ListingRowData[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="card mt-5 divide-y divide-line overflow-hidden">
      {items.map(({ id, href, title, monthlyRent, street, ward, landlordName, createdAt, imageUrl, status }) => (
        <li key={id}>
          <Link href={href} className="flex gap-4 p-4 hover:bg-paper focus-visible:-outline-offset-4">
            <RowPhoto url={imageUrl} />
            <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-6">
              <span className="block min-w-0 flex-1">
                <span className="block break-words font-semibold">{title}</span>
                <span className="block break-words text-sm text-muted">{street}, {ward}</span>
                <span className="block break-words text-sm text-muted">{landlordName}, gửi ngày {formatDate(createdAt)}</span>
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 sm:mt-0 sm:shrink-0 sm:flex-col sm:items-end">
                <span><strong>{formatVnd(monthlyRent)}</strong>/tháng</span>
                <StatusBadge status={status} />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const RowPhoto = ({ url }: { url: string | null }) => url
  ? <Photo src={url} alt="" sizes="96px" className="size-20 shrink-0 rounded-xl object-cover sm:size-24" />
  : <span className="grid size-20 shrink-0 place-items-center rounded-xl bg-paper text-muted sm:size-24"><Icon name="home" className="size-7" /></span>;
