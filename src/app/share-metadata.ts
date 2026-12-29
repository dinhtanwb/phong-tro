import type { Metadata } from "next";

export const SITE_NAME = "Phòng trọ TP.HCM (bản demo)";

/** Ảnh dùng khi trang không có ảnh riêng. */
const DEFAULT_IMAGE = { url: "/chia-se.png", width: 1200, height: 630, alt: "Phòng trọ TP.HCM: tìm phòng trọ gần chỗ học, chỗ làm" };

/** Zalo, Facebook không hiện được ảnh SVG, mà ảnh mẫu là SVG. */
const isShareable = (url: string) => /\.(jpg|png|webp)$/.test(url);

export const shareImages = (imageUrls: string[] = []) => {
  const own = imageUrls.find(isShareable);
  return own ? [{ url: own }] : [DEFAULT_IMAGE];
};

/** Phần chung cho mọi trang. Next.js tự lấy tiêu đề và mô tả của từng trang điền vào khi `openGraph` không ghi. */
export const shareCard = (imageUrls?: string[]) => ({
  openGraph: { type: "website", siteName: SITE_NAME, locale: "vi_VN", images: shareImages(imageUrls) },
  twitter: { card: "summary_large_image" },
}) satisfies Metadata;

/** Cho trang công khai có địa chỉ riêng: một địa chỉ chính, kèm ảnh nếu có. */
export function pageMetadata({ title, description, path, imageUrls }: { title: string; description: string; path: string; imageUrls?: string[] }): Metadata {
  const card = shareCard(imageUrls);
  return {
    title: `${title} | ${SITE_NAME}`,
    description,
    alternates: { canonical: path },
    openGraph: { ...card.openGraph, title, description, url: path },
    twitter: card.twitter,
  };
}
