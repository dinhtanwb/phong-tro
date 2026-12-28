import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { getListingDetail, type ListingDetailData } from "@/core/listings/get-listing-detail";
import type { ListingFee } from "@/core/listings/fees";
import { moveInCost } from "@/core/listings/monthly-cost";
import { getNearbyUniversities } from "@/core/listings/get-nearby-universities";
import { getSimilarListings } from "@/core/listings/get-similar-listings";
import { getContainer } from "@/server/container";
import { ContactButtons } from "./contact-buttons";
import { CostCalculator } from "./cost-calculator";
import { Gallery } from "./gallery";
import { RecordView } from "./record-view";
import { ShareButton } from "./share-button";
import { formatDate, formatDistance, formatSize, formatVnd, feeLabels, feeUnitLabels, roomTypeLabels } from "../../labels";
import { BackToList } from "../../last-list";
import { ListingCard } from "../../listing-card";
import { directionsUrl } from "../../map/directions";
import { LocationMap } from "../../map/location-map";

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
      <RecordView id={listing.id} />
      <BackToList />

      {listing.imageUrls.length > 0 && <Gallery urls={listing.imageUrls} />}

      <h1 className="mt-6 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{listing.title}</h1>
      <p className="mt-2 text-muted">{listing.street}, {listing.ward} ({listing.legacyArea} cũ)</p>
      <p className="mt-4 text-2xl font-bold">
        {formatVnd(listing.monthlyRent)}
        <span className="text-base font-normal text-muted">/tháng</span>
      </p>
      <p className="text-sm text-muted">Chưa gồm điện, nước và các phí khác.</p>
      {listing.isVerified && <p className="mt-2 font-semibold text-brand">Đã xác minh</p>}

      <ContactButtons contact={listing.contact} />
      <div className="mt-3"><ShareButton title={listing.title} /></div>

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
      <Section title="Vị trí">
        <LocationMap title={listing.title} latitude={listing.latitude} longitude={listing.longitude} />
        <a
          href={directionsUrl(listing)} target="_blank" rel="noreferrer"
          className="mt-3 inline-flex min-h-12 items-center rounded-lg border border-brand px-5 font-semibold text-brand hover:bg-white"
        >
          Chỉ đường bằng Google Maps
        </a>
        <Suspense>
          <NearbyUniversities listing={listing} />
        </Suspense>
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

      {/* Tải sau để không làm chậm thông tin chính. */}
      <Suspense>
        <SimilarListings listing={listing} />
      </Suspense>
    </main>
  );
}

async function NearbyUniversities({ listing }: { listing: ListingDetailData }) {
  const items = await getNearbyUniversities(getContainer(), listing).catch((error: unknown) => {
    console.error("Không tải được các trường gần phòng:", error);
    return [];
  });
  if (items.length === 0) return null;
  return (
    <div className="mt-5 max-w-2xl">
      <h3 className="font-semibold">Trường đại học gần đây</h3>
      <p className="text-sm text-muted">Khoảng cách đường chim bay, đường đi thực tế sẽ dài hơn.</p>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {items.map(({ code, name, campus, distanceKm }) => (
          <li key={code} className="flex justify-between gap-4 py-3">
            <span>{name} <span className="text-muted">({campus})</span></span>
            <span className="shrink-0 font-semibold">{formatDistance(distanceKm)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function SimilarListings({ listing }: { listing: ListingDetailData }) {
  // Phần phụ của trang: tải lỗi thì ẩn đi, không làm hỏng thông tin chính.
  const items = await getSimilarListings(getContainer(), listing).catch((error: unknown) => {
    console.error("Không tải được phòng tương tự:", error);
    return [];
  });
  if (items.length === 0) return null;
  return (
    <section className="mt-12 border-t border-line pt-8">
      <h2 className="text-xl font-semibold">Phòng tương tự</h2>
      <ul className="mt-4 grid gap-x-5 gap-y-8 sm:grid-cols-3">
        {items.map((item) => <ListingCard key={item.id} listing={item} />)}
      </ul>
    </section>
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
