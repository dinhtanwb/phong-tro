import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { listingMetadata } from "@/app/phong/[id]/listing-metadata";
import { shareImages } from "@/app/share-metadata";
import { listingDetail } from "./fake-listing";

test("chia sẻ một phòng thì hiện tên phòng, giá và ảnh bìa", () => {
  const listing = listingDetail();
  expect(listingMetadata(listing)).toMatchObject({
    alternates: { canonical: `/phong/${listing.id}` },
    description: "3.500.000 đ/tháng, phòng trọ 25 m², Lý Thường Kiệt, Phường Diên Hồng (Quận 10 cũ).",
    openGraph: { title: "Phòng có gác gần Bách khoa", locale: "vi_VN", images: [{ url: "https://anh.example.com/tin/a/1.jpg" }] },
    twitter: { card: "summary_large_image" },
  });
});

test("phòng không có ảnh, hoặc chỉ có ảnh mẫu SVG, thì dùng ảnh chung", () => {
  for (const urls of [undefined, [], ["/samples/room-1.svg"]]) {
    const [image] = shareImages(urls);
    expect(image).toMatchObject({ url: "/chia-se.png", width: 1200, height: 630 });
    expect(existsSync(`public${image!.url}`)).toBe(true);
  }
});
