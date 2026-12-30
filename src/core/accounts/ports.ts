import type { Member, MemberQuery } from "./members";
import type { RateRule } from "./rate-limit";
import type { SignUpRole, UserRole } from "./roles";

export interface NewAccount {
  fullName: string;
  email: string;
  password: string;
  role: SignUpRole;
}

export interface AccountGateway {
  /** Tạo tài khoản người thuê hoặc chủ trọ. Email không phân biệt chữ hoa, chữ thường. */
  register(account: NewAccount): Promise<"created" | "email_taken">;
}

export interface CurrentUser {
  id: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  phoneVerified: boolean;
  role: UserRole;
}

export interface Session {
  /** Chuỗi bí mật: ai có chuỗi này là đăng nhập được, không ghi ra log. */
  token: string;
  expiresAt: Date;
}

export interface SessionGateway {
  /** Mở phiên mới. Sai email hoặc sai mật khẩu đều trả về null. Đúng mật khẩu mà tài khoản đang bị khóa thì ném AccountLockedError. */
  open(email: string, password: string): Promise<Session | null>;
  /** Vai trò và việc khóa đọc lại từ dữ liệu mỗi lần, nên có hiệu lực ngay. Tài khoản đang bị khóa thì trả về null. */
  findUser(token: string): Promise<CurrentUser | null>;
  /** Hủy đúng phiên này. Các thiết bị khác của cùng tài khoản vẫn đăng nhập. */
  close(token: string): Promise<void>;
}

export interface RateLimiter {
  /** Ghi nhận một lần thử. Trả về null nếu được thử, hoặc thời điểm được thử lại nếu đang bị khóa. */
  take(key: string, rule: RateRule): Promise<Date | null>;
  /** Đếm lại từ đầu, dùng khi đã nhập đúng. */
  clear(key: string): Promise<void>;
}

export interface Mailer {
  send(message: { to: string; subject: string; text: string }): Promise<void>;
}

export type CodePurpose = "verify_email" | "reset_password";

/** Thao tác trên tài khoản đã có. `userId` luôn là người đang đăng nhập. */
export interface AccountStore {
  /** Số khác số cũ thì phải xác thực lại. */
  updateProfile(userId: string, profile: { fullName: string; phone: string | null }): Promise<void>;
  /** Trả về false nếu mật khẩu đang dùng không đúng. Đổi xong thì hủy mọi phiên khác, giữ lại phiên `sessionToken`. */
  changePassword(userId: string, change: { current: string; next: string; sessionToken: string }): Promise<boolean>;
  /** Tạo mã dùng một lần để gửi qua email, mã cũ cùng mục đích hết hiệu lực. Trả về null nếu email chưa có tài khoản. */
  createCode(purpose: CodePurpose, email: string, minutes: number): Promise<string | null>;
  /** Trả về false nếu mã sai, đã dùng hoặc hết hạn. */
  verifyEmail(code: string): Promise<boolean>;
  /** Đặt mật khẩu mới bằng mã gửi qua email và hủy mọi phiên. Trả về email của tài khoản, hoặc null nếu mã không dùng được. */
  resetPassword(code: string, password: string): Promise<string | null>;
  /** Khóa mọi ảnh trong tin và nháp của người này. */
  imageKeysOf(userId: string): Promise<string[]>;
  /** Xóa tài khoản cùng tin đã đăng, tin đã lưu và mọi phiên. Trả về false nếu mật khẩu không đúng. */
  deleteAccount(userId: string, password: string): Promise<boolean>;
}

/** Người dùng thật, chỉ dành cho admin. */
export interface MemberStore {
  /** Mới đăng ký trước. `total` là số người khớp, kể cả phần vượt `limit`. */
  search(query: MemberQuery): Promise<{ items: Member[]; total: number }>;
  /** Khóa, hủy mọi phiên đăng nhập và ghi nhật ký. Trả về false nếu đã khóa, không có người này, hoặc là admin. */
  lock(adminId: string, id: string, reason: string): Promise<boolean>;
  /** Trả về false nếu không có người này hoặc không bị khóa. */
  unlock(adminId: string, id: string): Promise<boolean>;
  /** Trả về false nếu số hiện tại không còn là `phone`, đã xác thực rồi, hoặc không có người này. Có ghi nhật ký. */
  verifyPhone(adminId: string, id: string, phone: string): Promise<boolean>;
  /** Trả về false nếu số chưa xác thực. Có ghi nhật ký. */
  unverifyPhone(adminId: string, id: string): Promise<boolean>;
}
