import { sql } from "drizzle-orm";
import {
  boolean, check, doublePrecision, index, integer, jsonb, pgSchema, primaryKey, smallint, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { USER_ROLES } from "../../core/accounts/roles";
import { ADMIN_ACTIONS } from "../../core/listings/admin-log";
import type { ListingContent } from "../../core/listings/compare-versions";
import { FEE_TYPES, FEE_UNITS } from "../../core/listings/fees";
import { ERROR_SOURCES } from "../../core/ops/ports";
import { REPORT_REASONS, REPORT_STATUSES } from "../../core/listings/reports";
import { LISTING_STATUSES, ROOM_TYPES } from "../../core/listings/types";

/**
 * Dùng schema riêng thay cho "public": Data API của Supabase mặc định công khai
 * "public", nên bảng ở đây không bị lộ qua API đó. Đây vẫn là PostgreSQL chuẩn.
 */
export const app = pgSchema("app");

export const userRole = app.enum("user_role", USER_ROLES);
export const roomType = app.enum("room_type", ROOM_TYPES);
export const listingStatus = app.enum("listing_status", LISTING_STATUSES);
export const feeType = app.enum("fee_type", FEE_TYPES);
export const feeUnit = app.enum("fee_unit", FEE_UNITS);
export const adminAction = app.enum("admin_action", ADMIN_ACTIONS);
export const reportReason = app.enum("report_reason", REPORT_REASONS);
export const errorSource = app.enum("error_source", ERROR_SOURCES);
export const reportStatus = app.enum("report_status", REPORT_STATUSES);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
};

/** Cũng là bảng người dùng của phần đăng nhập. Chủ trọ mẫu không có email nên không đăng nhập được. */
export const profiles = app.table("profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: text("full_name").notNull(),
  /** Luôn là chữ thường. */
  email: text("email").unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  phone: text("phone"),
  /** Lúc admin xác nhận đúng số này là của người đó. Đổi số thì trống lại. */
  phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }),
  role: userRole("role").notNull().default("renter"),
  isSample: boolean("is_sample").notNull().default(false),
  /** Trống khi tài khoản không bị khóa. */
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  lockReason: text("lock_reason"),
  ...timestamps,
});

/** Cách đăng nhập của từng người. Các cột token do Better Auth quy định, chỉ dùng nếu sau này đăng nhập qua Google, Facebook. */
export const accounts = app.table(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    providerId: text("provider_id").notNull(),
    accountId: text("account_id").notNull(),
    /** Mật khẩu đã băm, không bao giờ là mật khẩu gốc. */
    password: text("password"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    ...timestamps,
  },
  (t) => [index("accounts_user_idx").on(t.userId), uniqueIndex("accounts_provider_idx").on(t.providerId, t.accountId)],
);

/** Phiên đăng nhập. */
export const sessions = app.table(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    ...timestamps,
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** Mã dùng một lần, ví dụ để đặt lại mật khẩu. */
export const verifications = app.table(
  "verifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

/** Đếm số lần thử, ví dụ nhập sai mật khẩu. Khóa gồm loại việc và email. */
export const rateLimits = app.table(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    attempts: integer("attempts").notNull().default(1),
    lastAt: timestamp("last_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("rate_limits_last_at_idx").on(t.lastAt)],
);

export const listings = app.table(
  "listings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    houseRules: text("house_rules").notNull().default(""),
    roomType: roomType("room_type").notNull(),
    monthlyRent: integer("monthly_rent").notNull(),
    deposit: integer("deposit").notNull().default(0),
    areaSqm: smallint("area_sqm").notNull(),
    bedrooms: smallint("bedrooms").notNull().default(1),
    maxOccupants: smallint("max_occupants").notNull(),
    houseNumber: text("house_number").notNull().default(""),
    street: text("street").notNull(),
    ward: text("ward").notNull(),
    legacyArea: text("legacy_area").notNull(),
    /** Trống cả hai khi tin chưa có vị trí. */
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    status: listingStatus("status").notNull().default("pending"),
    rejectionReason: text("rejection_reason"),
    /** Lý do admin ẩn tin, và trạng thái ngay trước đó để khôi phục. Trống khi tin không bị ẩn. */
    blockedReason: text("blocked_reason"),
    blockedFrom: listingStatus("blocked_from"),
    /** Mỗi máy tính một lượt, không tính chủ trọ. */
    viewCount: integer("view_count").notNull().default(0),
    isVerified: boolean("is_verified").notNull().default(false),
    isSample: boolean("is_sample").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("listings_status_created_idx").on(t.status, t.createdAt.desc()),
    index("listings_status_rent_idx").on(t.status, t.monthlyRent),
    index("listings_owner_idx").on(t.ownerId),
    check("listings_rent_positive", sql`${t.monthlyRent} > 0`),
    check("listings_deposit_not_negative", sql`${t.deposit} >= 0`),
    check("listings_area_positive", sql`${t.areaSqm} > 0`),
    check("listings_bedrooms_positive", sql`${t.bedrooms} > 0`),
    check("listings_occupants_positive", sql`${t.maxOccupants} > 0`),
    check("listings_latitude_range", sql`${t.latitude} between -90 and 90`),
    check("listings_location_complete", sql`(${t.latitude} is null) = (${t.longitude} is null)`),
    check("listings_longitude_range", sql`${t.longitude} between -180 and 180`),
  ],
);

/** Tin đang viết, được phép thiếu hoặc sai. Chỉ thành một dòng trong listings khi gửi duyệt. */
export const listingDrafts = app.table(
  "listing_drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    values: jsonb("values").$type<Record<string, unknown>>().notNull(),
    ...timestamps,
  },
  (t) => [index("listing_drafts_owner_idx").on(t.ownerId, t.updatedAt)],
);

const listingId = () => uuid("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" });

/** Nội dung của tin trước khi chủ trọ sửa và gửi duyệt lại, để admin so với bản mới. Mỗi tin chỉ giữ một bản. */
export const listingPreviousVersions = app.table("listing_previous_versions", {
  listingId: listingId().primaryKey(),
  content: jsonb("content").$type<ListingContent>().notNull(),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamps.createdAt,
});

export const listingFees = app.table(
  "listing_fees",
  {
    listingId: listingId(),
    type: feeType("type").notNull(),
    unit: feeUnit("unit").notNull(),
    amount: integer("amount").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.listingId, t.type] }),
    check("listing_fees_amount_not_negative", sql`${t.amount} >= 0`),
  ],
);

export const listingImages = app.table(
  "listing_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: listingId(),
    storageKey: text("storage_key").notNull(),
    position: smallint("position").notNull(),
  },
  (t) => [uniqueIndex("listing_images_position_idx").on(t.listingId, t.position)],
);

export const amenities = app.table("amenities", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
});

export const listingAmenities = app.table(
  "listing_amenities",
  {
    listingId: listingId(),
    amenityCode: text("amenity_code").notNull().references(() => amenities.code),
  },
  (t) => [primaryKey({ columns: [t.listingId, t.amenityCode] })],
);

/** Không còn dùng: danh sách trường nay nằm ở src/infrastructure/areas/hcmc-schools.json. */
export const universities = app.table("universities", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
  campus: text("campus").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
});

export const favorites = app.table(
  "favorites",
  {
    profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    listingId: listingId(),
    /** Giá lúc lưu, hoặc lúc người lưu xác nhận đã xem thay đổi gần nhất. */
    knownRent: integer("known_rent"),
    /** Người lưu đã biết là phòng này cho thuê rồi. */
    knownRented: boolean("known_rented").notNull().default(false),
    /** Ghi chú riêng, chỉ người lưu đọc được. */
    note: text("note").notNull().default(""),
    createdAt: timestamps.createdAt,
  },
  (t) => [primaryKey({ columns: [t.profileId, t.listingId] })],
);

/** Bộ lọc hay dùng của từng người. */
export const savedFilters = app.table(
  "saved_filters",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** Phần sau dấu "?" của trang tìm phòng, đã chuẩn hóa bằng toQuery. */
    query: text("query").notNull(),
    createdAt: timestamps.createdAt,
  },
  (t) => [uniqueIndex("saved_filters_profile_query_idx").on(t.profileId, t.query)],
);

export const reports = app.table(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Trống khi tin đã bị xóa. Báo cáo vẫn được giữ, để xóa tin không phải là cách xóa dấu vết. */
    listingId: uuid("listing_id").references(() => listings.id, { onDelete: "set null" }),
    /** Tiêu đề lúc báo cáo. */
    listingTitle: text("listing_title").notNull(),
    reporterId: uuid("reporter_id").references(() => profiles.id, { onDelete: "set null" }),
    reason: reportReason("reason").notNull(),
    details: text("details"),
    status: reportStatus("status").notNull().default("open"),
    /** Ghi chú của admin khi đóng báo cáo, người gửi đọc được. */
    note: text("note").notNull().default(""),
    handledBy: uuid("handled_by").references(() => profiles.id, { onDelete: "set null" }),
    handledAt: timestamp("handled_at", { withTimezone: true }),
    createdAt: timestamps.createdAt,
  },
  (t) => [
    index("reports_status_idx").on(t.status, t.createdAt),
    // Mỗi người chỉ có một báo cáo đang chờ cho mỗi tin. Xử lý xong thì báo cáo lại được.
    uniqueIndex("reports_one_open_idx").on(t.reporterId, t.listingId).where(sql`${t.status} = 'open'`),
  ],
);

/** Nhật ký thao tác của admin, chỉ ghi thêm. Xóa tin hoặc xóa tài khoản admin thì dòng nhật ký vẫn còn. */
export const adminActions = app.table(
  "admin_actions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    adminId: uuid("admin_id").references(() => profiles.id, { onDelete: "set null" }),
    action: adminAction("action").notNull(),
    listingId: uuid("listing_id").references(() => listings.id, { onDelete: "set null" }),
    /** Tiêu đề lúc thao tác, để vẫn đọc được khi tin đã đổi hoặc đã xóa. Trống khi thao tác với tài khoản. */
    listingTitle: text("listing_title"),
    /** Người bị khóa hoặc được mở khóa, và tên lúc đó. Trống khi thao tác với tin. */
    memberId: uuid("member_id").references(() => profiles.id, { onDelete: "set null" }),
    memberName: text("member_name"),
    note: text("note").notNull().default(""),
    createdAt: timestamps.createdAt,
  },
  (t) => [index("admin_actions_created_idx").on(t.createdAt.desc()), index("admin_actions_listing_idx").on(t.listingId, t.createdAt.desc())],
);

/** Lỗi của web, các lần giống nhau gom thành một dòng. Không chứa thông tin cá nhân. */
export const errorGroups = app.table(
  "error_groups",
  {
    key: text("key").primaryKey(),
    source: errorSource("source").notNull(),
    task: text("task").notNull(),
    message: text("message").notNull(),
    total: integer("total").notNull().default(1),
    firstAt: timestamp("first_at", { withTimezone: true }).notNull().defaultNow(),
    lastAt: timestamp("last_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("error_groups_last_at_idx").on(t.lastAt)],
);
