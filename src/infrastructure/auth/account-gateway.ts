import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { isAPIError } from "better-auth/api";
import { and, eq, gt, isNotNull, isNull } from "drizzle-orm";
import { AccountLockedError } from "@/core/accounts/lock-account";
import type { AccountGateway, SessionGateway } from "@/core/accounts/ports";
import type { SignUpRole } from "@/core/accounts/roles";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/core/accounts/sign-up";
import type { Database } from "@/infrastructure/postgres/client";
import { accounts, profiles, sessions, verifications } from "@/infrastructure/postgres/schema";

const SESSION_SECONDS = 30 * 24 * 60 * 60;
const WRONG_CREDENTIALS = ["INVALID_EMAIL_OR_PASSWORD", "INVALID_EMAIL"];

/**
 * Chỉ gọi Better Auth từ máy chủ, không mở đường dẫn /api/auth,
 * nên mọi yêu cầu đều phải đi qua phần kiểm tra trong core.
 */
export function createAccountGateway(db: Database, secret: string): AccountGateway & SessionGateway {
  const auth = betterAuth({
    secret,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: profiles, account: accounts, session: sessions, verification: verifications },
      transaction: true,
    }),
    user: { fields: { name: "fullName" }, additionalFields: { role: { type: "string", required: true } } },
    advanced: { database: { generateId: "uuid" } },
    emailAndPassword: {
      enabled: true,
      autoSignIn: false,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: MAX_PASSWORD_LENGTH,
    },
    session: { expiresIn: SESSION_SECONDS },
    telemetry: { enabled: false },
  });

  const isTaken = async (email: string) => (await db.$count(profiles, eq(profiles.email, email))) > 0;

  return {
    async register({ fullName, email: rawEmail, password, role }) {
      const email = rawEmail.toLowerCase();
      // Lớp chặn thứ hai sau core: đường đăng ký không thể tạo ra admin.
      const safeRole: SignUpRole = role === "landlord" ? "landlord" : "renter";
      // Khi autoSignIn tắt, Better Auth không báo lỗi trùng email mà trả về như đã tạo, nên phải tự kiểm tra.
      if (await isTaken(email)) return "email_taken";
      try {
        const { user } = await auth.api.signUpEmail({ body: { name: fullName, email, password, role: safeRole } });
        // Người khác vừa đăng ký cùng email ngay sau lần kiểm tra ở trên: id trả về không có thật.
        return (await db.$count(profiles, eq(profiles.id, user.id))) > 0 ? "created" : "email_taken";
      } catch (error) {
        if (await isTaken(email)) return "email_taken";
        throw error;
      }
    },

    async open(email, password) {
      try {
        const { token, user } = await auth.api.signInEmail({ body: { email, password } });
        const [locked] = await db.select({ reason: profiles.lockReason }).from(profiles).where(and(eq(profiles.id, user.id), isNotNull(profiles.lockedAt)));
        if (locked) {
          await db.delete(sessions).where(eq(sessions.token, token));
          throw new AccountLockedError(locked.reason ?? "");
        }
        return { token, expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000) };
      } catch (error) {
        if (isAPIError(error) && WRONG_CREDENTIALS.includes(error.body?.code ?? "")) return null;
        throw error;
      }
    },

    async findUser(token) {
      const [user] = await db
        .select({ id: profiles.id, fullName: profiles.fullName, email: profiles.email, emailVerified: profiles.emailVerified, phone: profiles.phone, phoneVerified: isNotNull(profiles.phoneVerifiedAt).mapWith(Boolean), role: profiles.role })
        .from(sessions)
        .innerJoin(profiles, eq(profiles.id, sessions.userId))
        .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date()), isNull(profiles.lockedAt)));
      // Tài khoản đăng nhập được thì luôn có email, chỉ chủ trọ mẫu là không.
      return user?.email ? { ...user, email: user.email } : null;
    },

    async close(token) {
      await db.delete(sessions).where(eq(sessions.token, token));
    },
  };
}
