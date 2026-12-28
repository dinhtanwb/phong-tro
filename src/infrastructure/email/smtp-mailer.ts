import { createTransport } from "nodemailer";
import type { Mailer } from "@/core/accounts/ports";

/** SMTP là chuẩn chung, nên đổi nhà cung cấp chỉ cần đổi SMTP_URL. */
export function createSmtpMailer(url: string, from: string): Mailer {
  const transport = createTransport({ url, connectionTimeout: 8_000, greetingTimeout: 8_000, socketTimeout: 8_000 });
  return {
    async send({ to, subject, text }) {
      await transport.sendMail({ from, to, subject, text });
    },
  };
}

/** Chỉ dùng khi phát triển: in thư ra cửa sổ chạy `npm run dev` thay vì gửi thật. */
export function createConsoleMailer(): Mailer {
  return {
    async send({ to, subject, text }) {
      console.info(`\n--- Thư chưa gửi thật (chưa có SMTP_URL) ---\nTới: ${to}\nTiêu đề: ${subject}\n\n${text}\n---\n`);
    },
  };
}
