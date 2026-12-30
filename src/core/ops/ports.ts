/** Nơi xảy ra lỗi: máy chủ hay trình duyệt của người dùng. */
export const ERROR_SOURCES = ["server", "browser"] as const;
export type ErrorSource = (typeof ERROR_SOURCES)[number];

export type ErrorReport = {
  source: ErrorSource;
  /** Việc đang làm, ví dụ "Gửi duyệt". */
  task: string;
  /** Đã bỏ thông tin cá nhân, xem cleanMessage. */
  message: string;
};

/** Các lần lỗi giống nhau gom thành một dòng. */
export type ErrorGroup = ErrorReport & { key: string; total: number; firstAt: Date; lastAt: Date };

export interface ErrorLog {
  /** Cùng `key` thì chỉ tăng số lần. Tự xóa các lỗi không gặp lại trong 30 ngày. */
  add(key: string, report: ErrorReport): Promise<void>;
  /** Mới gặp trước. `total` kể cả phần vượt `limit`. */
  list(limit: number): Promise<{ items: ErrorGroup[]; total: number }>;
  /** Trả về false nếu không còn lỗi này. Lỗi gặp lại thì hiện lại từ đầu. */
  remove(key: string): Promise<boolean>;
}
