import type { AccountStore, CurrentUser, Mailer, RateLimiter } from "./ports";
import { EMAIL_RULE, takeAttempt } from "./rate-limit";

const VALID_HOURS = 24;

export type SendVerificationResult = { status: "sent" | "already_verified" | "signed_out" } | { status: "limited"; minutes: number };

export async function sendVerification(
  { store, mailer, limiter }: { store: Pick<AccountStore, "createCode">; mailer: Mailer; limiter: RateLimiter },
  actor: Pick<CurrentUser, "email" | "emailVerified"> | null,
  link: (code: string) => string,
): Promise<SendVerificationResult> {
  if (!actor) return { status: "signed_out" };
  if (actor.emailVerified) return { status: "already_verified" };
  const minutes = await takeAttempt(limiter, `gui-xac-nhan:${actor.email}`, EMAIL_RULE);
  if (minutes > 0) return { status: "limited", minutes };
  const code = await store.createCode("verify_email", actor.email, VALID_HOURS * 60);
  if (!code) return { status: "signed_out" };
  await mailer.send({
    to: actor.email,
    subject: "Xác nhận email của bạn",
    text: [
      "Chào bạn,",
      "Email này vừa được dùng để đăng ký tài khoản tại Phòng trọ TP.HCM. Mở liên kết dưới đây rồi bấm nút xác nhận:",
      link(code),
      `Liên kết dùng được trong ${VALID_HOURS} giờ. Nếu bạn không đăng ký, hãy bỏ qua thư này.`,
    ].join("\n\n"),
  });
  return { status: "sent" };
}
