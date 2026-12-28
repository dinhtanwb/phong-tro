export interface NewAccount {
  fullName: string;
  email: string;
  password: string;
}

export interface AccountGateway {
  /** Tạo tài khoản người thuê. Email không phân biệt chữ hoa, chữ thường. */
  register(account: NewAccount): Promise<"created" | "email_taken">;
}
