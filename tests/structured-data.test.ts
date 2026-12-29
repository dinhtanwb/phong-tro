import { expect, test } from "vitest";
import { structuredData, toScriptJson } from "@/app/phong/[id]/structured-data";
import { listingDetail } from "./fake-listing";

const urlOf = (path: string) => new URL(path, "https://example.com").href;

test("khai đúng giá, diện tích, địa chỉ và vị trí của phòng", () => {
  const listing = listingDetail();
  expect(structuredData(listing, urlOf)).toMatchObject({
    "@type": "RealEstateListing",
    url: `https://example.com/phong/${listing.id}`,
    image: listing.imageUrls,
    offers: { price: 3_500_000, priceCurrency: "VND", priceSpecification: { unitCode: "MON" } },
    mainEntity: {
      floorSize: { value: 25, unitCode: "MTK" }, address: { streetAddress: "12/3, Lý Thường Kiệt, Phường Diên Hồng", addressCountry: "VN" },
      geo: { latitude: 10.7722, longitude: 106.6577 },
    },
  });
});

test("tin chưa có vị trí thì không khai tọa độ", () => {
  expect(structuredData(listingDetail({ latitude: null, longitude: null }), urlOf)!.mainEntity).not.toHaveProperty("geo");
});

test("phòng minh họa thì không khai, và không bao giờ lộ tên hay số điện thoại chủ trọ", () => {
  expect(structuredData(listingDetail({ contact: { status: "sample", landlordName: "Cô Ba" } }), urlOf)).toBeNull();
  const json = toScriptJson(structuredData(listingDetail({ contact: { status: "available", landlordName: "Cô Ba", phone: "0911222333" } }), urlOf)!);
  expect(json).not.toMatch(/Cô Ba|0911222333/);
});

test("chữ chủ trọ gõ không thoát ra khỏi thẻ script được", () => {
  const description = "</script><script>alert(1)</script>";
  const json = toScriptJson(structuredData(listingDetail({ description }), urlOf)!);
  expect(json).not.toContain("<");
  expect(JSON.parse(json).description).toBe(description);
});
