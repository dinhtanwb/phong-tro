import { pointOf } from "@/core/geo";
import type { ListingDetailData } from "@/core/listings/get-listing-detail";
import { roomTypeLabels } from "../../labels";

/**
 * Mô tả phòng theo schema.org để công cụ tìm kiếm hiểu giá, diện tích và địa chỉ.
 * null với phòng minh họa: không khai với công cụ tìm kiếm một phòng không có thật.
 * Không đưa tên và số điện thoại chủ trọ vào đây, vì phần này để máy đọc hàng loạt.
 */
export function structuredData(listing: ListingDetailData, urlOf: (path: string) => string) {
  if (listing.contact.status === "sample") return null;
  const url = urlOf(`/phong/${listing.id}`);
  const point = pointOf(listing);
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: listing.title,
    description: listing.description,
    url,
    datePosted: listing.createdAt.toISOString(),
    dateModified: listing.updatedAt.toISOString(),
    image: listing.imageUrls.map(urlOf),
    offers: {
      "@type": "Offer",
      url,
      price: listing.monthlyRent,
      priceCurrency: "VND",
      businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
      availability: "https://schema.org/InStock",
      // MON là mã của "tháng".
      priceSpecification: { "@type": "UnitPriceSpecification", price: listing.monthlyRent, priceCurrency: "VND", unitCode: "MON" },
    },
    mainEntity: {
      "@type": "Accommodation",
      name: listing.title,
      accommodationCategory: roomTypeLabels[listing.roomType],
      numberOfBedrooms: listing.bedrooms,
      // MTK là mã của mét vuông.
      floorSize: { "@type": "QuantitativeValue", value: listing.areaSqm, unitCode: "MTK" },
      occupancy: { "@type": "QuantitativeValue", maxValue: listing.maxOccupants },
      amenityFeature: listing.amenities.map((name) => ({ "@type": "LocationFeatureSpecification", name, value: true })),
      address: {
        "@type": "PostalAddress",
        streetAddress: [listing.houseNumber, listing.street, listing.ward].filter(Boolean).join(", "),
        addressLocality: "Thành phố Hồ Chí Minh",
        addressCountry: "VN",
      },
      ...(point && { geo: { "@type": "GeoCoordinates", ...point } }),
    },
  };
}

/** Chữ do chủ trọ gõ có thể chứa "</script>", nên phải đổi dấu "<" để không thoát ra khỏi thẻ. */
export const toScriptJson = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");
