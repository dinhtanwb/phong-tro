import type { UserRole } from "@/core/accounts/roles";

/** Các trang phải đăng nhập và vai trò được vào. Trang riêng mới phải khai báo ở đây rồi gọi requirePage. */
export const PRIVATE_PAGES = {
  "/tin-cua-toi": { label: "Tin của tôi", roles: ["landlord"] },
} as const satisfies Record<string, { label: string; roles: readonly UserRole[] }>;

export type PrivatePage = keyof typeof PRIVATE_PAGES;
