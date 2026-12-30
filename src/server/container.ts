import "server-only";
import { createAddressLocator } from "@/infrastructure/areas/address-locator";
import { createSchoolDirectory } from "@/infrastructure/areas/school-directory";
import { createStreetDirectory } from "@/infrastructure/areas/street-directory";
import { createWardDirectory } from "@/infrastructure/areas/ward-directory";
import { createAccountGateway } from "@/infrastructure/auth/account-gateway";
import { createAccountStore } from "@/infrastructure/auth/account-store";
import { createConsoleMailer, createSmtpMailer, type CheckableMailer } from "@/infrastructure/email/smtp-mailer";
import { createDatabase, type Database } from "@/infrastructure/postgres/client";
import { checkMigrations, pingDatabase } from "@/infrastructure/postgres/database-health";
import { createErrorLog } from "@/infrastructure/postgres/error-log";
import { createFavoriteStore } from "@/infrastructure/postgres/favorite-store";
import { createListingDraftStore } from "@/infrastructure/postgres/listing-draft-store";
import { createPostgresListingRepository } from "@/infrastructure/postgres/listing-repository";
import { createMemberStore } from "@/infrastructure/postgres/member-store";
import { createOwnListingStore } from "@/infrastructure/postgres/own-listing-store";
import { createReportStore } from "@/infrastructure/postgres/report-store";
import { createReviewStore } from "@/infrastructure/postgres/review-store";
import { createSavedFilterStore } from "@/infrastructure/postgres/saved-filter-store";
import { createViewCounter } from "@/infrastructure/postgres/view-counter";
import { retryReads } from "@/infrastructure/postgres/retry-reads";
import { createRateLimiter } from "@/infrastructure/postgres/rate-limiter";
import type { ImageStorage, RemoveImages } from "@/core/listings/ports";
import { createLocalStorage } from "@/infrastructure/storage/local-storage";
import { createS3Storage } from "@/infrastructure/storage/s3-storage";
import { createImageUrls } from "@/infrastructure/storage/image-urls";

// Chỉ giữ kết nối khi Next.js nạp lại code lúc phát triển. Không giữ các adapter,
// nếu không server dev sẽ tiếp tục dùng bản adapter cũ sau khi sửa code.
const globalStore = globalThis as typeof globalThis & { __database?: Database };

function getDatabase(): Database {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Thiếu DATABASE_URL. Xem .env.example.");
  return (globalStore.__database ??= createDatabase(url).db);
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("Thiếu AUTH_SECRET. Xem .env.example.");
  return secret;
}

/**
 * Nơi duy nhất nối core với nhà cung cấp cụ thể.
 * Muốn đổi vendor: viết adapter mới trong infrastructure rồi thay tại đây.
 */
function createContainer() {
  const schools = createSchoolDirectory();
  return {
    listings: retryReads(createPostgresListingRepository(getDatabase(), schools)),
    schools,
    places: createAddressLocator(),
    streets: createStreetDirectory(),
    wards: createWardDirectory(),
    images: createImageUrls(process.env.IMAGE_BASE_URL),
  };
}

let container: ReturnType<typeof createContainer> | undefined;

export function getContainer() {
  return (container ??= createContainer());
}

let accounts: ReturnType<typeof createAccountGateway> | undefined;

/** Tách khỏi container: thiếu AUTH_SECRET thì chỉ phần tài khoản lỗi, vẫn tìm và xem phòng được. */
export function getAccounts() {
  return (accounts ??= createAccountGateway(getDatabase(), getAuthSecret()));
}

let limiter: ReturnType<typeof createRateLimiter> | undefined;

export function getRateLimiter() {
  return (limiter ??= createRateLimiter(getDatabase()));
}

export const getAccountStore = () => createAccountStore(getDatabase());

export const getMembers = () => createMemberStore(getDatabase());

let mailer: CheckableMailer | undefined;

export function getMailer(): CheckableMailer {
  if (mailer) return mailer;
  const { SMTP_URL, MAIL_FROM, NODE_ENV } = process.env;
  if (SMTP_URL && MAIL_FROM) return (mailer = createSmtpMailer(SMTP_URL, MAIL_FROM));
  if (NODE_ENV === "production") throw new Error("Thiếu SMTP_URL hoặc MAIL_FROM. Xem .env.example.");
  return (mailer = createConsoleMailer());
}

export const getOwnListings = () => createOwnListingStore(getDatabase());

export const getViewCounter = () => createViewCounter(getDatabase());

export const getReviews = () => createReviewStore(getDatabase());

export const getFavorites = () => createFavoriteStore(getDatabase());

export const getSavedFilterStore = () => createSavedFilterStore(getDatabase());

export const databaseProbes = [
  { name: "database", run: () => pingDatabase(getDatabase()) },
  { name: "migrations", run: () => checkMigrations(getDatabase()) },
] as const;

export const getErrorLog = () => createErrorLog(getDatabase());

export const getReports = () => createReportStore(getDatabase());

export const getDrafts = () => createListingDraftStore(getDatabase());

const localImages = createLocalStorage(".data/anh");
const usesLocalImages = () => process.env.NODE_ENV !== "production" && !process.env.S3_ENDPOINT;

export function getImageStorage(): ImageStorage {
  if (usesLocalImages()) return localImages;
  const { S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, IMAGE_BASE_URL } = process.env;
  if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY || !IMAGE_BASE_URL) {
    throw new Error("Thiếu cấu hình nơi lưu ảnh (S3_*, IMAGE_BASE_URL). Xem .env.example.");
  }
  return createS3Storage({
    endpoint: S3_ENDPOINT, region: S3_REGION || "auto", bucket: S3_BUCKET, accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY,
  });
}

export const readLocalImage = async (key: string) => (usesLocalImages() ? localImages.read(key) : null);

export const removeImages: RemoveImages = async (keys) => {
  if (keys.length === 0) return;
  try {
    const storage = getImageStorage();
    const results = await Promise.allSettled(keys.map((key) => storage.remove(key)));
    const failed = results.filter(({ status }) => status === "rejected").length;
    if (failed > 0) console.error(`Còn ${failed}/${keys.length} tệp ảnh chưa xóa được.`);
  } catch (error) {
    console.error("Xóa ảnh lỗi:", error instanceof Error ? error.message : "không rõ");
  }
};
