export const ADMIN_ACTIONS = ["approve", "reject", "verify", "unverify", "resolve_reports", "dismiss_reports", "block", "unblock"] as const;
export type AdminAction = (typeof ADMIN_ACTIONS)[number];

/** Một dòng nhật ký. Chỉ được ghi thêm, không có chức năng sửa hay xóa. */
export type AdminLogEntry = {
  id: string;
  action: AdminAction;
  /** null nếu tài khoản admin đó đã bị xóa. */
  adminName: string | null;
  /** null nếu tin đã bị xóa. Tiêu đề vẫn là tiêu đề lúc thao tác. */
  listingId: string | null;
  listingTitle: string;
  /** Lý do từ chối, lý do ẩn hoặc ghi chú khi đóng báo cáo, trống với các thao tác khác. */
  note: string;
  createdAt: Date;
};
