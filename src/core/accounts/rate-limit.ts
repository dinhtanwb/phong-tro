import type { RateLimiter } from "./ports";

export interface RateRule {
  /** Số lần được thử trước khi bị khóa. */
  max: number;
  /** Khóa bao lâu, tính từ lần thử cuối được chấp nhận. Nghỉ đủ thời gian này thì đếm lại từ đầu. */
  minutes: number;
}

/** Dùng chung cho mọi chỗ hỏi mật khẩu: đăng nhập, đổi mật khẩu, xóa tài khoản. */
export const PASSWORD_RULE: RateRule = { max: 5, minutes: 15 };
/** Đếm cả email chưa có tài khoản, nếu không người lạ sẽ dò được email nào có. */
export const passwordKey = (email: string) => `mat-khau:${email}`;

/** Gửi thư: chặn việc dùng trang web để làm phiền hộp thư người khác. */
export const EMAIL_RULE: RateRule = { max: 3, minutes: 15 };

/** Số phút còn bị khóa, làm tròn lên. Trả về 0 nếu được thử. Gọi trước khi kiểm tra, để nhiều yêu cầu cùng lúc không lách được. */
export async function takeAttempt(limiter: RateLimiter, key: string, rule: RateRule): Promise<number> {
  const retryAt = await limiter.take(key, rule);
  return retryAt ? Math.max(1, Math.ceil((retryAt.getTime() - Date.now()) / 60_000)) : 0;
}
