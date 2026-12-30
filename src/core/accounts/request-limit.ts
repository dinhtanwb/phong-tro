import type { RateLimiter } from "./ports";
import type { RateRule } from "./rate-limit";

/**
 * Số lần một người được làm mỗi việc trong một khoảng thời gian.
 * "Một người" là một địa chỉ mạng, mà cả dãy trọ hay ký túc xá thường dùng chung một địa chỉ, nên phải để rộng tay.
 */
export const REQUEST_RULES = {
  "dang-nhap": { max: 50, minutes: 15 },
  "dang-ky": { max: 20, minutes: 60 },
  "quen-mat-khau": { max: 20, minutes: 60 },
  "luot-xem": { max: 300, minutes: 60 },
  "bao-loi": { max: 10, minutes: 60 },
} as const satisfies Record<string, RateRule>;

/**
 * Trả về 0 nếu được làm, hoặc số phút phải chờ.
 * Đếm theo từng khoảng cố định, để người dùng đều đặn không bị cộng dồn mãi như takeAttempt.
 */
export async function takeInPeriod(limiter: Pick<RateLimiter, "take">, key: string, rule: RateRule, now = Date.now()): Promise<number> {
  const span = rule.minutes * 60_000;
  const period = Math.floor(now / span);
  const retryAt = await limiter.take(`${key}:${period}`, rule);
  return retryAt ? Math.max(1, Math.ceil(((period + 1) * span - now) / 60_000)) : 0;
}

/** `visitor` null (không biết là ai) thì không chặn. */
export async function takeRequest(limiter: Pick<RateLimiter, "take">, action: keyof typeof REQUEST_RULES, visitor: string | null, now = Date.now()): Promise<number> {
  return visitor ? takeInPeriod(limiter, `ip:${action}:${visitor}`, REQUEST_RULES[action], now) : 0;
}
