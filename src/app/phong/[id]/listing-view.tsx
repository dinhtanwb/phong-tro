import Link from "next/link";
import { pointOf, type Point } from "@/core/geo";
import type { ListingDetailData } from "@/core/listings/get-listing-detail";
import type { ListingFee } from "@/core/listings/fees";
import { moveInCost } from "@/core/listings/monthly-cost";
import { getNearbySchools } from "@/core/listings/get-nearby-schools";
import { schoolPath } from "@/core/listings/school-page";
import { getContainer } from "@/server/container";
import { ContactBar } from "./contact-bar";
import { ContactButtons } from "./contact-buttons";
import { CostCalculator } from "./cost-calculator";
import { DepositTips } from "./deposit-tips";
import { Gallery } from "./gallery";
import { ShareButton } from "./share-button";
import { VerifiedNote } from "./verified-note";
import { formatDate, formatDistance, formatSize, formatVnd, formatWard, feeLabels, feeUnitLabels, roomTypeLabels } from "../../labels";
import { SaveButton } from "../../save-button";
import { directionsUrl } from "../../map/directions";
import { LocationMap } from "../../map/location-map";

/** Nội dung một tin, dùng chung cho trang chi tiết và trang xem trước của chủ trọ. */
export function ListingView({ listing, isPreview = false }: { listing: ListingDetailData; isPreview?: boolean }) {
  const houseRules = listing.houseRules.split("\n").map((rule) => rule.trim()).filter(Boolean);
  const point = pointOf(listing);
  const facts = [
    ["Loại phòng", roomTypeLabels[listing.roomType]],
    ["Diện tích", formatSize(listing.areaSqm)],
    ["Số phòng ngủ", `${listing.bedrooms} phòng ngủ`],
    ["Số người tối đa", `${listing.maxOccupants} người`],
    ["Tiền cọc", listing.deposit > 0 ? formatVnd(listing.deposit) : "Không cần cọc"],
  ];

  return (
    <>
      {listing.imageUrls.length > 0 && <Gallery urls={listing.imageUrls} />}

      {/* Màn hình rộng: khung giá và liên hệ nằm bên phải, đứng yên khi cuộn. Điện thoại: nằm ngay dưới tiêu đề. */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{listing.title}</h1>
          <p className="mt-2 text-muted">{[listing.houseNumber, listing.street].filter(Boolean).join(" ")}, {formatWard(listing)}</p>
        </div>
        <aside aria-label="Giá và liên hệ" className="lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-6 lg:self-start lg:rounded-lg lg:border lg:border-line lg:bg-white lg:p-5">
          <p className="mt-4 text-2xl font-bold lg:mt-0">
            {formatVnd(listing.monthlyRent)}
            <span className="text-base font-normal text-muted">/tháng</span>
          </p>
          <p className="text-sm text-muted">Chưa gồm điện, nước và các phí khác.</p>
          {(!isPreview || listing.isVerified) && <VerifiedNote isVerified={listing.isVerified} isSample={listing.contact.status === "sample"} />}
          {isPreview ? <ContactButtons contact={listing.contact} /> : (
            <ContactBar contact={listing.contact} rent={listing.monthlyRent}><ContactButtons contact={listing.contact} /></ContactBar>
          )}
          {listing.contact.status === "available" && listing.contact.isPhoneVerified && <p className="mt-2 text-sm text-muted">Người quản trị đã xác thực đây đúng là số của chủ trọ.</p>}
          {!isPreview && (
            <div className="mt-3 flex flex-wrap items-start gap-2">
              <SaveButton id={listing.id} title={listing.title} />
              <ShareButton title={listing.title} />
            </div>
          )}
          {!isPreview && <DepositTips />}
        </aside>
        <div className="min-w-0">
      <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-line py-5 sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <Section title="Mô tả">
        <p className="max-w-prose whitespace-pre-line">{listing.description}</p>
      </Section>
      <Section title="Tiện ích">
        <TextList short items={listing.amenities} empty="Chủ trọ chưa ghi tiện ích." />
      </Section>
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
      <Section title="Nội quy">
        <TextList items={houseRules} empty="Chủ trọ chưa ghi nội quy." />
      </Section>

      <Section title="Vị trí">
        {point ? (
          <>
            <LocationMap title={listing.title} {...point} />
            <p className="mt-2 max-w-prose text-sm text-muted">
              {isPreview ? "Bản đồ tự đặt ghim theo địa chỉ bạn ghi, có thể lệch. Tin được duyệt xong, bạn chỉnh được ở trang Tin của tôi." : "Ghim trên bản đồ có thể lệch. Bạn hỏi chủ trọ chỗ chính xác trước khi đến xem."}
            </p>
            <a
              href={directionsUrl(point)} target="_blank" rel="noreferrer"
              className="mt-3 inline-flex min-h-12 items-center rounded-lg border border-brand px-5 font-semibold text-brand hover:bg-white"
            >
              Chỉ đường bằng Google Maps
            </a>
            <NearbySchools from={point} />
          </>
        ) : (
          <p className="text-muted">
            {isPreview ? "Không tìm thấy đường này trên bản đồ. Tin được duyệt xong, bạn tự ghim được ở trang Tin của tôi." : "Tin này chưa có vị trí trên bản đồ. Bạn hỏi chủ trọ để biết chỗ chính xác."}
          </p>
        )}
      </Section>
      <p className="mt-8 text-sm text-muted">
        Cập nhật ngày <time dateTime={listing.updatedAt.toISOString()}>{formatDate(listing.updatedAt)}</time>
      </p>
        </div>
      </div>
    </>
  );
}

function NearbySchools({ from }: { from: Point }) {
  const items = getNearbySchools(getContainer(), from);
  if (items.length === 0) return null;
  return (
    <div className="mt-5 max-w-2xl">
      <h3 className="font-semibold">Trường gần đây</h3>
      <p className="text-sm text-muted">Khoảng cách đường chim bay, đường đi thực tế sẽ dài hơn. Dữ liệu trường: © OpenStreetMap.</p>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {items.map(({ code, name, campus, distanceKm }) => (
          <li key={code} className="flex justify-between gap-4 py-3">
            <Link href={schoolPath(code)} className="min-w-0 underline decoration-line underline-offset-4 hover:text-brand">{name}{campus && <span className="text-muted"> ({campus})</span>}</Link>
            <span className="shrink-0 font-semibold">{formatDistance(distanceKm)}</span>
          </li>
        ))}
      </ul>
    </div>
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

/** `short`: mỗi mục chỉ vài chữ, đủ chỗ xếp hai cột cả trên điện thoại. */
function TextList({ items, empty, short = false }: { items: string[]; empty: string; short?: boolean }) {
  if (items.length === 0) return <p className="text-muted">{empty}</p>;
  return (
    <ul className={`grid list-disc *:min-w-0 gap-x-8 gap-y-2 pl-5 marker:text-brand sm:grid-cols-2 ${short ? "grid-cols-2" : ""}`}>
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}
