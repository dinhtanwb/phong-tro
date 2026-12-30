import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getNearbySchools } from "@/core/listings/get-nearby-schools";
import { getPlaceListings } from "@/core/listings/get-place-listings";
import { NO_FILTERS, withSchool } from "@/core/listings/listing-filters";
import { schoolLabel, schoolPath } from "@/core/listings/school-page";
import type { School } from "@/core/listings/types";
import { wardPath } from "@/core/listings/ward-slug";
import { getContainer } from "@/server/container";
import { formatDistance } from "../../labels";
import { LinkSection, placeMetadata, PlacePage } from "../../place-page";

const filtersOf = (code: string) => withSchool(NO_FILTERS, code);
const titleOf = (school: School) => `Phòng trọ gần ${schoolLabel(school)}`;

// generateMetadata và trang cùng cần, cache để chỉ đọc một lần mỗi lượt xem.
const loadListings = cache((code: string) => getPlaceListings(getContainer(), filtersOf(code)));

export async function generateMetadata({ params }: PageProps<"/truong/[code]">): Promise<Metadata> {
  const school = getContainer().schools.find((await params).code);
  return school ? placeMetadata({ title: titleOf(school), path: schoolPath(school.code) }, await loadListings(school.code)) : {};
}

export default async function SchoolPage({ params }: PageProps<"/truong/[code]">) {
  const school = getContainer().schools.find((await params).code);
  if (!school) notFound();
  const filters = filtersOf(school.code);
  const nearby = getNearbySchools(getContainer(), school).filter(({ code }) => code !== school.code);
  return (
    <PlacePage
      title={titleOf(school)} filters={filters} listings={await loadListings(school.code)}
      note={<>Trong vòng {filters.radiusKm} km đường chim bay, phòng gần trường nhất ở trên. Trường thuộc <Link href={wardPath(getContainer().wards, school.ward)} className="font-semibold text-ink underline underline-offset-4 hover:text-brand">{school.ward}</Link>.</>}
    >
      <LinkSection
        title="Trường khác gần đây" note="Dữ liệu trường: © OpenStreetMap."
        links={nearby.map((each) => ({ href: schoolPath(each.code), label: schoolLabel(each), detail: formatDistance(each.distanceKm) }))}
      />
    </PlacePage>
  );
}
