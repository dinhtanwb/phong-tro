import type { AccountStore, Mailer, RateLimiter } from "./ports";
import { EMAIL_RULE, passwordKey, takeAttempt } from "./rate-limit";
import { checkEmail, checkNewPassword, type NewPasswordError } from "./sign-up";

const VALID_MINUTES = 30;

export type RequestResetResult =
  | { status: "invalid"; error: "required" | "invalid" }
  | { status: "limited"; minutes: number }
  /** Nơi gọi phải trả lời người dùng trước rồi mới chạy `deliver`, nếu không thời gian chờ sẽ để lộ email nào có tài khoản. */
  | { status: "accepted"; deliver: () => Promise<void> };

export async function requestPasswordReset(
  { store, mailer, limiter }: { store: Pick<AccountStore, "createCode">; mailer: Mailer; limiter: RateLimiter },
  rawEmail: string,
  link: (code: string) => string,
): Promise<RequestResetResult> {
  const email = rawEmail.trim().toLowerCase();
  const error = checkEmail(email);
  if (error) return { status: "invalid", error };
  const minutes = await takeAttempt(limiter, `quen-mat-khau:${email}`, EMAIL_RULE);
  if (minutes > 0) return { status: "limited", minutes };
  return {
    status: "accepted",
    async deliver() {
      const code = await store.createCode("reset_password", email, VALID_MINUTES);
      if (!code) return;
      await mailer.send({
        to: email,
        subject: "Đặt lại mật khẩu",
        text: [
          "Chào bạn,",
          "Có người vừa yêu cầu đặt lại mật khẩu cho tài khoản của bạn tại Phòng trọ TP.HCM. Mở liên kết dưới đây để đặt mật khẩu mới:",
          link(code),
          `Liên kết dùng được trong ${VALID_MINUTES} phút. Nếu không phải bạn yêu cầu, hãy bỏ qua thư này, mật khẩu không thay đổi.`,
        ].join("\n\n"),
      });
    },
  };
}

export type ResetPasswordResult = { status: "changed" } | { status: "invalid_code" } | { status: "invalid"; error: NewPasswordError };

export async function resetPassword(
  { store, limiter }: { store: Pick<AccountStore, "resetPassword">; limiter: RateLimiter },
  input: { code: string; password: string },
): Promise<ResetPasswordResult> {
  const error = checkNewPassword(input.password);
  if (error) return { status: "invalid", error };
  const email = await store.resetPassword(input.code, input.password);
  if (!email) return { status: "invalid_code" };
  // Đang bị khóa vì nhập sai nhiều lần thì được đăng nhập ngay bằng mật khẩu mới.
  await limiter.clear(passwordKey(email));
  return { status: "changed" };
}
