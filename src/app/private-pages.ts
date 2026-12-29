import { LISTING_ROLES, USER_ROLES, type UserRole } from "@/core/accounts/roles";

/** Các trang phải đăng nhập và vai trò được vào. Trang riêng mới phải khai báo ở đây rồi gọi requirePage. */
export const PRIVATE_PAGES = {
  "/tai-khoan": { label: "Tài khoản", roles: USER_ROLES },
  "/tin-da-luu": { label: "Tin đã lưu", roles: USER_ROLES },
  "/bo-loc-da-luu": { label: "Bộ lọc đã lưu", roles: USER_ROLES },
  "/bao-cao-da-gui": { label: "Báo cáo đã gửi", roles: USER_ROLES },
  "/tin-cua-toi": { label: "Tin của tôi", roles: LISTING_ROLES },
  "/tong-quan": { label: "Tổng quan", roles: ["admin"] },
  "/duyet-tin": { label: "Duyệt tin", roles: ["admin"] },
  "/xu-ly-bao-cao": { label: "Xử lý báo cáo", roles: ["admin"] },
  "/quan-ly-tin": { label: "Quản lý tin", roles: ["admin"] },
  "/nguoi-dung": { label: "Người dùng", roles: ["admin"] },
  "/thong-ke": { label: "Thống kê theo tuần", roles: ["admin"] },
  "/tinh-trang": { label: "Tình trạng hệ thống", roles: ["admin"] },
  "/loi-he-thong": { label: "Lỗi hệ thống", roles: ["admin"] },
  "/nhat-ky": { label: "Nhật ký admin", roles: ["admin"] },
} as const satisfies Record<string, { label: string; roles: readonly UserRole[] }>;

export type PrivatePage = keyof typeof PRIVATE_PAGES;

/** Các mục trong menu tài khoản của một vai trò: đúng những trang vai trò đó vào được. */
export const linksFor = (role: UserRole) =>
  Object.entries(PRIVATE_PAGES)
    .filter(([, page]) => (page.roles as readonly UserRole[]).includes(role))
    .map(([href, { label }]) => ({ href, label }));
