import { UIHubFooter, type FooterColumn } from "@/components/ui/ui-hub-footer";
import { SITE_NAME } from "./share-metadata";

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    label: "Tìm phòng",
    links: [
      { label: "Tất cả phòng", href: "/" },
      { label: "Xem trên bản đồ", href: "/?xem=ban_do" },
      { label: "So sánh phòng", href: "/so-sanh" },
    ],
  },
  {
    label: "Cho thuê",
    links: [
      { label: "Đăng tin cho thuê", href: "/tin-cua-toi/dang-tin" },
      { label: "Tin của tôi", href: "/tin-cua-toi" },
      { label: "Quy định đăng tin", href: "/quy-dinh-dang-tin" },
    ],
  },
  {
    label: "Tài khoản",
    links: [
      { label: "Tài khoản của tôi", href: "/tai-khoan" },
      { label: "Tin đã lưu", href: "/tin-da-luu" },
      { label: "Bộ lọc đã lưu", href: "/bo-loc-da-luu" },
    ],
  },
];

export function HomeFooter() {
  return (
    <UIHubFooter
      brand={SITE_NAME}
      pitch="Phòng quanh các trường đại học, cho sinh viên và người đi làm. Dữ liệu minh họa."
      wordmark="PHÒNG TRỌ"
      copyright={`© 2026 ${SITE_NAME}`}
      columns={FOOTER_COLUMNS}
    />
  );
}
