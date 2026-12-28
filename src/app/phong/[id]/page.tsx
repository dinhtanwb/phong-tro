import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getListingDetail } from "@/core/listings/get-listing-detail";
import type { ListingFee } from "@/core/listings/fees";
import { moveInCost } from "@/core/listings/monthly-cost";
import { getContainer } from "@/server/container";
import { ContactButtons } from "./contact-buttons";
import { CostCalculator } from "./cost-calculator";
import { formatDate, formatSize, formatVnd, feeLabels, feeUnitLabels, roomTypeLabels } from "../../labels";

// generateMetadata và trang cùng cần dữ liệu này, cache để chỉ đọc một lần mỗi lượt xem.
const loadListing = cache((id: string) => getListingDetail(getContainer(), id));

export async function generateMetadata({ params }: PageProps<"/phong/[id]">): Promise<Metadata> {
  const listing = await loadListing((await params).id);
  return { title: listing ? `${listing.title} | Phòng trọ TP.HCM (bản demo)` : "Không tìm thấy phòng" };
}

export default async function ListingPage({ params }: PageProps<"/phong/[id]">) {
  const listing = await loadListing((await params).id);
  if (!listing) notFound();

  const houseRules = listing.houseRules.split("\n").map((rule) => rule.trim()).filter(Boolean);
  const facts = [
    ["Loại phòng", roomTypeLabels[listing.roomType]],
    ["Diện tích", formatSize(listing.areaSqm)],
    ["Số phòng ngủ", `${listing.bedrooms} phòng ngủ`],
    ["Số người tối đa", `${listing.maxOccupants} người`],
    ["Tiền cọc", listing.deposit > 0 ? formatVnd(listing.deposit) : "Không cần cọc"],
  ];

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <Link href="/" className="inline-block py-2 font-semibold text-brand hover:underline">← Danh sách phòng</Link>

      {listing.imageUrls.length > 0 && (
        <ul
          aria-label="Ảnh phòng"
          className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto sm:grid sm:grid-cols-3 sm:overflow-visible"
        >
          {listing.imageUrls.map((url, i) => (
            <li
              key={url}
              className="aspect-[4/3] w-[88%] shrink-0 snap-start overflow-hidden rounded-lg bg-line only:w-full sm:w-auto sm:first:col-span-2 sm:first:row-span-2 sm:only:col-span-3"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Ảnh ${i + 1} của phòng`} loading={i === 0 ? "eager" : "lazy"} className="size-full object-cover" />
            </li>
          ))}
        </ul>
      )}

      <h1 className="mt-6 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{listing.title}</h1>
      <p className="mt-2 text-muted">{listing.street}, {listing.ward} ({listing.legacyArea} cũ)</p>
      <p className="mt-4 text-2xl font-bold">
        {formatVnd(listing.monthlyRent)}
        <span className="text-base font-normal text-muted">/tháng</span>
      </p>
      <p className="text-sm text-muted">Chưa gồm điện, nước và các phí khác.</p>
      {listing.isVerified && <p className="mt-2 font-semibold text-brand">Đã xác minh</p>}

      <ContactButtons contact={listing.contact} />

      <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-line py-5 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <Section title="Các khoản phí">
        <FeeTable fees={listing.fees} />
      </Section>
      {listing.fees.length > 0 && (
        <Section title="Tính tổng chi phí mỗi tháng">
          <CostCalculator rent={listing.monthlyRent} fees={listing.fees} maxOccupants={listing.maxOccupants} />
        </Section>
      )}
      <Section title="Tiền cần có khi dọn vào">
        <p className="text-xl font-bold">{formatVnd(moveInCost(listing.monthlyRent, listing.deposit))}</p>
        <p className="mt-1 text-muted">
          {listing.deposit > 0
            ? `Gồm tiền phòng tháng đầu ${formatVnd(listing.monthlyRent)} và tiền cọc ${formatVnd(listing.deposit)}.`
            : "Chỉ gồm tiền phòng tháng đầu, phòng này không cần cọc."}
        </p>
      </Section>
      <Section title="Mô tả">
        <p className="max-w-prose whitespace-pre-line">{listing.description}</p>
      </Section>
      <Section title="Tiện ích">
        <TextList items={listing.amenities} empty="Chủ trọ chưa ghi tiện ích." />
      </Section>
      <Section title="Nội quy">
        <TextList items={houseRules} empty="Chủ trọ chưa ghi nội quy." />
      </Section>

      <p className="mt-8 text-sm text-muted">
        Cập nhật ngày <time dateTime={listing.updatedAt.toISOString()}>{formatDate(listing.updatedAt)}</time>
      </p>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function FeeTable({ fees }: { fees: ListingFee[] }) {
  if (fees.length === 0) return <p className="text-muted">Chủ trọ chưa ghi các khoản phí.</p>;
  return (
    <dl className="max-w-md divide-y divide-line border-y border-line">
      {fees.map(({ type, unit, amount }) => (
        <div key={type} className="flex justify-between gap-4 py-3">
          <dt>{feeLabels[type]}</dt>
          <dd className="font-semibold">
            {amount === 0 ? "Miễn phí" : <>{formatVnd(amount)}<span className="font-normal text-muted">{feeUnitLabels[unit]}</span></>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function TextList({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <p className="text-muted">{empty}</p>;
  return (
    <ul className="grid list-disc gap-x-8 gap-y-2 pl-5 marker:text-brand sm:grid-cols-2">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}
