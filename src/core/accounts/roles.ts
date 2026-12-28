export const USER_ROLES = ["renter", "landlord", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Vai trò được tự chọn khi đăng ký. Không bao giờ có admin. */
export const SIGN_UP_ROLES = ["renter", "landlord"] as const satisfies readonly UserRole[];
export type SignUpRole = (typeof SIGN_UP_ROLES)[number];

export const isSignUpRole = (value: string): value is SignUpRole => SIGN_UP_ROLES.some((role) => role === value);
