import type { ListingDetailData } from "@/core/listings/get-listing-detail";
import type { ListingRepository } from "@/core/listings/ports";

export const listingDetail = (overrides: Partial<ListingDetailData> = {}): ListingDetailData => ({
  id: "11111111-1111-4111-8111-111111111111", title: "Phòng có gác gần Bách khoa", description: "Phòng thoáng.", houseRules: "", houseNumber: "12/3",
  street: "Lý Thường Kiệt", ward: "Phường Diên Hồng", legacyArea: "Quận 10", roomType: "room", monthlyRent: 3_500_000, deposit: 3_500_000, areaSqm: 25,
  bedrooms: 1, maxOccupants: 2, latitude: 10.7722, longitude: 106.6577, isVerified: false, fees: [], amenities: ["Máy lạnh"],
  createdAt: new Date("2026-03-01T00:00:00Z"), updatedAt: new Date("2026-03-02T00:00:00Z"),
  imageUrls: ["https://anh.example.com/tin/a/1.jpg", "https://anh.example.com/tin/a/2.jpg"],
  contact: { status: "missing", landlordName: "Cô Ba" }, ...overrides,
});

// Core chạy được với kho dữ liệu giả, tức là không phụ thuộc cơ sở dữ liệu nào.
export const fakeListings = (overrides: Partial<ListingRepository>): ListingRepository => ({
  countPublished: async () => 0,
  findPublished: async () => [],
  findPublishedById: async () => null,
  countPublishedByStreet: async () => [],
  findSimilar: async () => [],
  findBySameLandlord: async () => [],
  findPublishedByIds: async () => [],
  findIndexable: async () => [],
  findAmenities: async () => [],
  ...overrides,
});
