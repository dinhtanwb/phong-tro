import { LISTING_ROLES, USER_ROLES, type UserRole } from "@/core/accounts/roles";
import type { IconName } from "./icons";

/** Các trang phải đăng nhập và vai trò được vào. Trang riêng mới phải khai báo ở đây rồi gọi requirePage. */
export const PRIVATE_PAGES = {
  "/tai-khoan": { label: "Tài khoản", icon: "user", group: "Cá nhân", roles: USER_ROLES },
  "/tin-da-luu": { label: "Tin đã lưu", icon: "heart", group: "Cá nhân", roles: USER_ROLES },
  "/bo-loc-da-luu": { label: "Bộ lọc đã lưu", icon: "filter", group: "Cá nhân", roles: USER_ROLES },
  "/bao-cao-da-gui": { label: "Báo cáo đã gửi", icon: "shield", group: "Cá nhân", roles: USER_ROLES },
  "/tin-cua-toi": { label: "Tin của tôi", icon: "home", group: "Cho thuê", roles: LISTING_ROLES },
  "/tong-quan": { label: "Tổng quan", icon: "grid", group: "Quản trị", roles: ["admin"] },
  "/duyet-tin": { label: "Duyệt tin", icon: "check", group: "Quản trị", roles: ["admin"] },
  "/xu-ly-bao-cao": { label: "Xử lý báo cáo", icon: "flag", group: "Quản trị", roles: ["admin"] },
  "/quan-ly-tin": { label: "Quản lý tin", icon: "building", group: "Quản trị", roles: ["admin"] },
  "/nguoi-dung": { label: "Người dùng", icon: "people", group: "Quản trị", roles: ["admin"] },
  "/thong-ke": { label: "Thống kê theo tuần", icon: "chart", group: "Quản trị", roles: ["admin"] },
  "/tinh-trang": { label: "Tình trạng hệ thống", icon: "pulse", group: "Quản trị", roles: ["admin"] },
  "/loi-he-thong": { label: "Lỗi hệ thống", icon: "alert", group: "Quản trị", roles: ["admin"] },
  "/nhat-ky": { label: "Nhật ký admin", icon: "clock", group: "Quản trị", roles: ["admin"] },
} as const satisfies Record<string, { label: string; icon: IconName; group: string; roles: readonly UserRole[] }>;

export type PrivatePage = keyof typeof PRIVATE_PAGES;

/** Các mục trong menu tài khoản của một vai trò: đúng những trang vai trò đó vào được. */
export const linksFor = (role: UserRole) =>
  Object.entries(PRIVATE_PAGES)
    .filter(([, page]) => (page.roles as readonly UserRole[]).includes(role))
    .map(([href, { label, icon, group }]) => ({ href, label, icon, group }));

/** Menu bên của các trang tài khoản: cùng các mục đó, chia theo nhóm. */
export const groupsFor = (role: UserRole) =>
  Object.entries(Object.groupBy(linksFor(role), ({ group }) => group)).map(([title, links = []]) => ({ title, links }));
