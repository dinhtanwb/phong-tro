export const ADMIN_ACTIONS = ["approve", "reject", "verify", "unverify", "resolve_reports", "dismiss_reports", "block", "unblock", "lock", "unlock", "verify_phone", "unverify_phone"] as const;
export type AdminAction = (typeof ADMIN_ACTIONS)[number];

/** Một dòng nhật ký. Chỉ được ghi thêm, không có chức năng sửa hay xóa. */
export type AdminLogEntry = {
  id: string;
  action: AdminAction;
  /** null nếu tài khoản admin đó đã bị xóa. */
  adminName: string | null;
  /** null nếu tin đã bị xóa, hoặc thao tác với tài khoản. */
  listingId: string | null;
  /** Tiêu đề lúc thao tác. null nếu thao tác với tài khoản. */
  listingTitle: string | null;
  /** null nếu tài khoản đã bị xóa, hoặc thao tác với tin. */
  memberId: string | null;
  /** Tên lúc thao tác. null nếu thao tác với tin. */
  memberName: string | null;
  /** Lý do từ chối, ẩn tin, khóa tài khoản hoặc ghi chú khi đóng báo cáo, trống với các thao tác khác. */
  note: string;
  createdAt: Date;
};
