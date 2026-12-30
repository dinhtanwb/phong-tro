import type { ListingStatus } from "@/core/listings/types";
import { listingStatusLabels } from "./labels";

const styles: Record<ListingStatus, string> = {
  pending: "border-amber-800/30 bg-sand text-amber-900", published: "border-brand bg-brand text-white", rejected: "border-red-700/30 bg-red-50 text-red-700",
  rented: "border-line bg-white text-ink", hidden: "border-line bg-white text-ink", blocked: "border-red-700/30 bg-red-50 text-red-700",
};

export const StatusBadge = ({ status, className = "" }: { status: ListingStatus; className?: string }) => (
  <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]} ${className}`}>{listingStatusLabels[status]}</span>
);
