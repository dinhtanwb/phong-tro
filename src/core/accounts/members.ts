import type { UserRole } from "./roles";

/** Một người dùng nhìn từ phía admin. */
export type Member = {
  id: string;
  fullName: string;
  /** null chỉ với tài khoản không đăng nhập được. */
  email: string | null;
  emailVerified: boolean;
  phone: string | null;
  role: UserRole;
  createdAt: Date;
  /** Số tin ở mọi trạng thái. */
  listingCount: number;
};

export type MemberQuery = {
  /** Mọi từ phải có trong tên, email hoặc số điện thoại, không phân biệt dấu và chữ hoa. Trống thì lấy mọi người. */
  text: string;
  role?: UserRole;
  /** Chỉ lấy đúng người này. */
  id?: string;
  limit: number;
};
