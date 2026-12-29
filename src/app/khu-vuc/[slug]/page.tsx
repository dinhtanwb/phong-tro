import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getBusyAreas } from "@/core/listings/get-busy-areas";
import { getPlaceListings } from "@/core/listings/get-place-listings";
import { NO_FILTERS, toQuery } from "@/core/listings/listing-filters";
import { schoolLabel, schoolPath, schoolsInWard } from "@/core/listings/school-page";
import { findWard, wardPath } from "@/core/listings/ward-slug";
import { getContainer } from "@/server/container";
import { schoolTypeLabels } from "../../labels";
import { LinkSection, placeMetadata, PlacePage } from "../../place-page";

const filtersOf = (area: string) => ({ ...NO_FILTERS, area });
const titleOf = (ward: string) => `Phòng trọ ${ward}, TP.HCM`;

// generateMetadata và trang cùng cần, cache để chỉ đọc một lần mỗi lượt xem.
const loadListings = cache((ward: string) => getPlaceListings(getContainer(), filtersOf(ward)));

export async function generateMetadata({ params }: PageProps<"/khu-vuc/[slug]">): Promise<Metadata> {
  const ward = findWard(getContainer().wards, (await params).slug);
  return ward ? placeMetadata({ title: titleOf(ward), path: wardPath(getContainer().wards, ward) }, await loadListings(ward)) : {};
}

export default async function WardPage({ params }: PageProps<"/khu-vuc/[slug]">) {
  const ward = findWard(getContainer().wards, (await params).slug);
  if (!ward) notFound();
  const [listings, { streets, otherWards }] = await Promise.all([loadListings(ward), getBusyAreas(getContainer(), ward)]);
  return (
    <PlacePage title={titleOf(ward)} filters={filtersOf(ward)} listings={listings}>
      <LinkSection
        title="Đường đang có phòng"
        links={streets.map(({ name, total }) => ({ href: `/?${toQuery({ ...filtersOf(ward), street: name })}`, label: name, detail: `${total} phòng` }))}
      />
      <LinkSection
        title={`Trường ở ${ward}`} note="Bấm vào trường để xem phòng gần đó. Dữ liệu trường: © OpenStreetMap."
        links={schoolsInWard(getContainer().schools, ward).map((school) => ({ href: schoolPath(school.code), label: schoolLabel(school), detail: schoolTypeLabels[school.type] }))}
      />
      <LinkSection title="Khu vực khác có nhiều phòng" links={otherWards.map(({ name, total }) => ({ href: wardPath(getContainer().wards, name), label: name, detail: `${total} phòng` }))} />
    </PlacePage>
  );
}
