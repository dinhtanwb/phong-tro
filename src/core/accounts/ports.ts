import type { SignUpRole } from "./roles";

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
