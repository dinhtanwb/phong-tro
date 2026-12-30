import Link from "next/link";
import { pointOf, type Point } from "@/core/geo";
import type { ListingDetailData } from "@/core/listings/get-listing-detail";
import type { ListingFee } from "@/core/listings/fees";
import { moveInCost } from "@/core/listings/monthly-cost";
import { getNearbySchools } from "@/core/listings/get-nearby-schools";
import { schoolPath } from "@/core/listings/school-page";
import { getContainer } from "@/server/container";
import { AmenityIcon } from "./amenity-icon";
import { ContactBar } from "./contact-bar";
import { ContactButtons } from "./contact-buttons";
import { CostCalculator } from "./cost-calculator";
import { DepositTips } from "./deposit-tips";
import { Gallery } from "./gallery";
import { ShareButton } from "./share-button";
import { VerifiedNote } from "./verified-note";
import { formatDate, formatDistance, formatSize, formatVnd, formatWard, feeLabels, feeUnitLabels, roomTypeLabels } from "../../labels";
import { Icon, type IconName } from "../../icons";
import { SaveButton } from "../../save-button";
import { directionsUrl } from "../../map/directions";
import { LocationMap } from "../../map/location-map";

/** Nội dung một tin, dùng chung cho trang chi tiết và trang xem trước của chủ trọ. */
export function ListingView({ listing, isPreview = false }: { listing: ListingDetailData; isPreview?: boolean }) {
  const houseRules = listing.houseRules.split("\n").map((rule) => rule.trim()).filter(Boolean);
  const point = pointOf(listing);
  const facts: [IconName, string, string][] = [
    ["home", "Loại phòng", roomTypeLabels[listing.roomType]],
    ["area", "Diện tích", formatSize(listing.areaSqm)],
    ["bed", "Phòng ngủ", `${listing.bedrooms} phòng`],
    ["people", "Ở tối đa", `${listing.maxOccupants} người`],
    ["wallet", "Tiền cọc", listing.deposit > 0 ? formatVnd(listing.deposit) : "Không cần cọc"],
  ];

  return (
    <>
      {listing.imageUrls.length > 0 && <Gallery urls={listing.imageUrls} />}

      {/* Màn hình rộng: khung giá và liên hệ nằm bên phải, đứng yên khi cuộn. Điện thoại: nằm ngay dưới tiêu đề. */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <div>
          <h1 className="mt-6 text-2xl leading-tight font-bold tracking-tight text-balance sm:text-3xl">{listing.title}</h1>
          <p className="mt-3 flex items-start gap-1.5 text-muted"><Icon name="pin" className="mt-0.5 size-5 text-brand" /><span className="min-w-0">{[listing.houseNumber, listing.street].filter(Boolean).join(" ")}, {formatWard(listing)}</span></p>
        </div>
        <aside aria-label="Giá và liên hệ" className="lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-6 lg:self-start lg:rounded-2xl lg:bg-white lg:p-6 lg:border lg:border-line lg:shadow-[0_6px_16px_rgb(0_0_0/0.12)]">
          <p className="mt-4 text-3xl font-bold tracking-tight lg:mt-0">
            {formatVnd(listing.monthlyRent)}
            <span className="text-base font-medium tracking-normal text-muted">/tháng</span>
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
      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-line pt-6 sm:grid-cols-3">
        {facts.map(([icon, label, value]) => (
          <div key={label} className="relative min-w-0 pl-10">
            <dt className="text-sm text-muted"><span className="absolute top-1 left-0"><Icon name={icon} className="size-6" /></span>{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <Section title="Mô tả">
        <p className="max-w-prose leading-relaxed whitespace-pre-line">{listing.description}</p>
      </Section>
      <Section title="Tiện ích">
        {listing.amenities.length === 0 ? <p className="text-muted">Chủ trọ chưa ghi tiện ích.</p> : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            {listing.amenities.map((name) => (
              <li key={name} className="flex min-w-0 items-center gap-3 font-medium"><span className="shrink-0"><AmenityIcon name={name} /></span><span className="min-w-0">{name}</span></li>
            ))}
          </ul>
        )}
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
        <div className="max-w-md rounded-xl bg-tint p-4 sm:p-5">
        <p className="text-2xl font-bold tracking-tight">{formatVnd(moveInCost(listing.monthlyRent, listing.deposit))}</p>
        <p className="mt-1 text-sm">
          {listing.deposit > 0
            ? `Gồm tiền phòng tháng đầu ${formatVnd(listing.monthlyRent)} và tiền cọc ${formatVnd(listing.deposit)}.`
            : "Chỉ gồm tiền phòng tháng đầu, phòng này không cần cọc."}
        </p>
        </div>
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
              className="mt-3 inline-flex min-h-12 items-center rounded-lg border border-ink px-5 font-semibold text-ink hover:bg-paper"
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
          <li key={code} className="flex items-center justify-between gap-4">
            <Link href={schoolPath(code)} className="flex min-h-12 min-w-0 flex-1 items-center py-2 underline decoration-line underline-offset-4 hover:text-brand"><span className="min-w-0">{name}{campus && <span className="text-muted"> ({campus})</span>}</span></Link>
            <span className="shrink-0 font-semibold">{formatDistance(distanceKm)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 border-t border-line pt-8">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function FeeTable({ fees }: { fees: ListingFee[] }) {
  if (fees.length === 0) return <p className="text-muted">Chủ trọ chưa ghi các khoản phí.</p>;
  return (
    <dl className="max-w-md divide-y divide-line rounded-xl border border-line bg-white px-4 sm:px-5">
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
    <ul className="grid list-disc gap-x-8 gap-y-2 pl-5 *:min-w-0 marker:text-brand sm:grid-cols-2">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}
