/** Mọi giá trị ở đây đều giả. Đặt đủ, kể cả giá trị trống, để không bao giờ dùng nhầm dữ liệu thật trong .env.local. */
const databaseUrl = process.env.E2E_DATABASE_URL ?? "postgresql://postgres:test@localhost:5432/postgres";
if (!["localhost", "127.0.0.1"].includes(new URL(databaseUrl).hostname)) throw new Error("E2E_DATABASE_URL phải là cơ sở dữ liệu trên máy này.");

export const PORTS = { web: 3210, mail: 3211, images: 3212 };

export const env = {
  DATABASE_URL: databaseUrl,
  DATABASE_MIGRATION_URL: databaseUrl,
  AUTH_SECRET: "chi-dung-khi-test-khong-phai-khoa-that",
  APP_URL: `http://localhost:${PORTS.web}`,
  SMTP_URL: `smtp://127.0.0.1:${PORTS.mail}`,
  MAIL_FROM: "test@example.com",
  VERIFY_PHONE: "0900000000",
  S3_ENDPOINT: `http://127.0.0.1:${PORTS.images}`,
  S3_REGION: "auto",
  S3_BUCKET: "anh",
  S3_ACCESS_KEY_ID: "test",
  S3_SECRET_ACCESS_KEY: "test",
  IMAGE_BASE_URL: `http://127.0.0.1:${PORTS.images}/anh`,
};
