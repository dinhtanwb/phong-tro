import type { Point } from "../geo";
import type { AdminLogEntry } from "./admin-log";
import type { RentGroup } from "./check-rent";
import type { PreviousVersion } from "./compare-versions";
import type { ReportOutcome } from "./close-reports";
import type { DraftValues } from "./draft";
import type { ImageType } from "./images";
import type { ListingFilters } from "./listing-filters";
import type { ReceivedReport, ReportReason, ReportStatus, SentReport } from "./reports";
import type { SavedFilter } from "./saved-filters";
import type { SavedListing } from "./saved-changes";
import type { AdminOverview, ListingDetail, ListingStatus, ListingSummary, ManagedListing, OwnListing, PendingListing, RoomType, School, WeekStats } from "./types";

/** Phần cần biết của một tin để lập danh sách trang công khai. */
export type IndexableListing = Pick<ListingDetail, "id" | "ward" | "latitude" | "longitude" | "updatedAt">;

/** Core chỉ biết hợp đồng này. Cách lưu trữ nằm trong src/infrastructure. Chỉ có việc đọc: mất kết nối thì được gọi lại, xem retry-reads.ts. */
export interface ListingRepository {
  countPublished(filters: ListingFilters): Promise<number>;
  /** Theo filters.sort. Cùng giá thì tin mới trước. */
  findPublished(query: { filters: ListingFilters; limit: number; offset: number }): Promise<ListingSummary[]>;
  /** null nếu id sai định dạng, không tồn tại, hoặc tin không ở trạng thái đang hiển thị. */
  findPublishedById(id: string): Promise<ListingDetail | null>;
  /** Không theo thứ tự nào. Bỏ qua id sai định dạng và tin không ở trạng thái đang hiển thị. */
  findPublishedByIds(ids: string[]): Promise<ListingSummary[]>;
  /** Tin khác đang hiển thị của cùng chủ trọ với tin `id`, mới nhất trước. */
  findBySameLandlord(query: { id: string; limit: number }): Promise<ListingSummary[]>;
  /** Tin khác đang hiển thị trong khoảng giá: cùng phường trước, rồi cùng loại, rồi giá gần nhất. */
  findSimilar(query: {
    id: string; ward: string; roomType: RoomType; monthlyRent: number; minRent: number; maxRent: number; limit: number;
  }): Promise<ListingSummary[]>;
  /** Số tin đang hiển thị ở từng phường. */
  /** street là địa chỉ nguyên văn trong tin. */
  countPublishedByStreet(): Promise<{ ward: string; street: string; total: number }[]>;
  /** Tin đang hiển thị, trừ phòng minh họa, mới cập nhật trước. */
  findIndexable(limit: number): Promise<IndexableListing[]>;
  findAmenities(): Promise<{ code: string; name: string }[]>;
}

/** Danh mục phường, xã, đặc khu hiện hành của TP.HCM. */
export interface WardDirectory {
  wardNames(): string[];
  /** Mã hành chính. null nếu không có trong danh mục. */
  codeOf(name: string): number | null;
}

/** Các trường ở TP.HCM, từ mầm non tới đại học. */
export interface SchoolDirectory {
  all(): School[];
  find(code: string): School | null;
}

/** Tên đường ở từng khu vực, viết theo streetName. */
export interface StreetDirectory {
  inWard(ward: string): string[];
}

/** Tìm vị trí gần đúng của một địa chỉ. */
export interface AddressLocator {
  /** Đúng số nhà thì sát chỗ, không thì là chỗ gần đó trên cùng đường, trong cùng phường. null nếu không biết đường này. */
  locate(address: { ward: string; street: string; houseNumber: string }): Point | null;
}

/** Nơi chứa ảnh chủ trọ tải lên. */
export interface ImageStorage {
  put(key: string, bytes: Uint8Array<ArrayBuffer>, type: ImageType): Promise<void>;
  /** Chép tệp trong cùng nơi lưu. Báo lỗi nếu ảnh gốc không còn. */
  copy(from: string, to: string): Promise<void>;
  /** Không báo lỗi nếu ảnh không còn. */
  remove(key: string): Promise<void>;
}

/** Xóa tệp ảnh không còn dùng. Không bao giờ ném lỗi: sót một tệp thừa còn hơn làm hỏng việc chính. */
export type RemoveImages = (keys: string[]) => Promise<void>;

export interface ImageUrls {
  toPublicUrl(key: string): string;
}

/** Tin đã kiểm tra đủ thông tin, sẵn sàng lưu. */
export type NewListing = Pick<
  ListingDetail,
  "title" | "description" | "houseRules" | "roomType" | "monthlyRent" | "deposit" | "areaSqm" | "bedrooms" | "maxOccupants"
  | "houseNumber" | "street" | "ward" | "legacyArea" | "latitude" | "longitude" | "fees"
> & { imageKeys: string[]; amenityCodes: string[] };

/** Tin đã gửi, ở mọi trạng thái. `ownerId` luôn là người đang đăng nhập; tin của người khác coi như không tồn tại. */
export interface OwnListingStore {
  /** Tin gửi gần nhất trước. */
  list(ownerId: string): Promise<OwnListing[]>;
  /** `rejectionReason` chỉ có khi tin đang bị từ chối, `blockedReason` chỉ có khi admin đang ẩn tin. */
  find(ownerId: string, id: string): Promise<{ status: ListingStatus; rejectionReason: string | null; blockedReason: string | null; detail: ListingDetail } | null>;
  /**
   * Thay toàn bộ nội dung và đặt trạng thái. "published" và "hidden" chỉ để giữ nguyên trạng thái đang có, không chuyển tin khác sang được.
   * `isVerified: false` để gỡ nhãn đã xác minh, bỏ trống thì giữ nguyên.
   * Trả về false nếu không phải tin của `ownerId` hoặc tin không ở trạng thái sửa được.
   */
  update(ownerId: string, id: string, listing: NewListing & { isVerified?: false }, status: "pending" | "published" | "hidden"): Promise<boolean>;
  /** Trả về false nếu không phải tin của `ownerId` hoặc tin không ở một trong các trạng thái `from`. */
  changeStatus(ownerId: string, id: string, from: readonly ListingStatus[], to: ListingStatus): Promise<boolean>;
  /** Trả về false nếu không phải tin của `ownerId` hoặc tin chưa được duyệt. */
  setLocation(ownerId: string, id: string, point: Point): Promise<boolean>;
  /** Trả về khóa các ảnh của tin vừa xóa. Rỗng nếu không phải tin của `ownerId`. */
  remove(ownerId: string, id: string): Promise<string[]>;
}

export interface ViewCounter {
  /** Chỉ đếm tin đang hiển thị, và bỏ qua khi `viewerId` là chủ tin. Không đổi ngày cập nhật của tin. */
  add(id: string, viewerId: string | null): Promise<void>;
}

/** Tin của mọi chủ trọ, chỉ dành cho admin. Không gồm dữ liệu mẫu. Thao tác nào đổi được tin thì cũng ghi vào nhật ký, tên người làm là `adminId`. */
export interface ReviewStore {
  overview(): Promise<AdminOverview>;
  /** Tuần chứa `now` và các tuần trước đó, mới nhất trước, đủ `weeks` dòng kể cả tuần không có gì. */
  weeklyStats(query: { weeks: number; now: Date }): Promise<WeekStats[]>;
  /**
   * Tin ở mọi trạng thái, mới nhất trước. Mọi từ trong `text` phải có trong tiêu đề, tên hoặc số điện thoại chủ trọ;
   * không phân biệt dấu và chữ hoa. Chuỗi trống thì trả về mọi tin. Có `status` thì chỉ lấy tin ở trạng thái đó. `total` là số tin khớp, kể cả phần vượt `limit`.
   */
  search(query: { text: string; status?: ListingStatus; limit: number }): Promise<{ items: ManagedListing[]; total: number }>;
  /** Một tin ở bất kỳ trạng thái nào. `rejectionReason` chỉ có khi tin đang bị từ chối, `blockedReason` chỉ có khi admin đang ẩn tin. */
  find(id: string): Promise<{ status: ListingStatus; rejectionReason: string | null; blockedReason: string | null; ownerId: string; isOwnerLocked: boolean; detail: ListingDetail } | null>;
  /** Nơi gửi thư cho chủ tin. null nếu không có tin này, chủ tin chưa xác nhận email hoặc đang bị khóa. */
  findOwnerContact(id: string): Promise<{ email: string; fullName: string; title: string } | null>;
  /** Tin chờ duyệt, chờ lâu nhất trước. */
  listPending(): Promise<PendingListing[]>;
  /** null nếu tin không còn chờ duyệt. */
  findPending(id: string): Promise<ListingDetail | null>;
  /** Bản trước khi chủ trọ sửa. null nếu tin gửi lần đầu hoặc không còn chờ duyệt. */
  findPrevious(id: string): Promise<PreviousVersion | null>;
  /** Giá thuê ở giữa của các tin đang hiển thị cùng loại phòng, trong khoảng diện tích, gồm cả phòng minh họa. */
  comparableRents(query: { exceptId: string; roomType: RoomType; ward: string; minArea: number; maxArea: number }): Promise<{ ward: RentGroup; city: RentGroup }>;
  /** Cho tin hiển thị. `seen` là updatedAt của bản admin đã xem. Trả về false nếu tin không còn chờ duyệt hoặc đã được sửa sau đó. */
  approve(adminId: string, id: string, seen: Date): Promise<boolean>;
  /** Từ chối và lưu lý do. `seen` và kết quả giống `approve`. */
  reject(adminId: string, id: string, seen: Date, reason: string): Promise<boolean>;
  /** Gắn nhãn đã xác minh cho tin đang hiển thị và chưa có nhãn. `seen` giống `approve`. Không đổi ngày cập nhật của tin. */
  verify(adminId: string, id: string, seen: Date): Promise<boolean>;
  /** Trả về false nếu không có tin này hoặc tin không có nhãn. */
  unverify(adminId: string, id: string): Promise<boolean>;
  /** Ẩn tin vi phạm và lưu lý do. Trả về false nếu tin không ở một trong các trạng thái BLOCKABLE_STATUSES. Không đổi ngày cập nhật của tin. */
  block(adminId: string, id: string, reason: string): Promise<boolean>;
  /** Đưa tin admin đã ẩn về trạng thái trước đó. Trả về false nếu tin không bị admin ẩn. */
  unblock(adminId: string, id: string): Promise<boolean>;
  /** Nhật ký, mới nhất trước. Có `listingId` thì chỉ lấy của tin đó. */
  listActions(query: { listingId?: string; limit: number; offset?: number }): Promise<AdminLogEntry[]>;
}

/** Tin đã lưu. `profileId` luôn là người đang đăng nhập; không ai xem hay sửa được danh sách của người khác. */
export interface FavoriteStore {
  /** Tin ở mọi trạng thái, mới lưu trước. */
  list(profileId: string): Promise<SavedListing[]>;
  /** Chuỗi trống để xóa ghi chú. Trả về false nếu tin không có trong danh sách của người này. */
  setNote(profileId: string, listingId: string, note: string): Promise<boolean>;
  /** Ghi nhận người lưu đã biết giá và tình trạng hiện tại của mọi tin đã lưu. */
  markSeen(profileId: string): Promise<void>;
  /** Chỉ lưu được tin đang hiển thị. Lưu lại tin đã lưu thì không đổi gì. "too_many" khi đã có `max` tin. */
  add(profileId: string, listingId: string, max: number): Promise<"saved" | "not_found" | "too_many">;
  /** Không báo lỗi nếu tin không có trong danh sách. */
  remove(profileId: string, listingId: string): Promise<void>;
}

/** Báo cáo tin vi phạm. */
export interface ReportStore {
  /** Chỉ nhận báo cáo về tin thật đang hiển thị. "duplicate" khi người này đã có một báo cáo đang chờ về tin đó. */
  add(reporterId: string, listingId: string, report: { reason: ReportReason; details: string }): Promise<"sent" | "duplicate" | "not_found" | "own_listing">;
  /** Báo cáo của chính người này, mới nhất trước. */
  listByReporter(reporterId: string, limit: number): Promise<SentReport[]>;
  /** Báo cáo của mọi người, chỉ dành cho admin. Đang chờ thì cũ nhất trước, đã xong thì mới nhất trước. `total` kể cả phần vượt `limit`. */
  list(query: { status: ReportStatus; limit: number }): Promise<{ items: ReceivedReport[]; total: number }>;
  /** Đóng các báo cáo còn chờ trong `ids`, mỗi tin ghi một dòng nhật ký. Trả về số báo cáo vừa đóng. */
  close(adminId: string, ids: string[], outcome: ReportOutcome, note: string): Promise<number>;
}

/** Bộ lọc đã lưu. `profileId` luôn là người đang đăng nhập. */
export interface SavedFilterStore {
  /** Mới lưu trước. */
  list(profileId: string): Promise<SavedFilter[]>;
  /** Lưu lại bộ lọc đã có thì không đổi gì. "too_many" khi đã có `max` bộ lọc. */
  add(profileId: string, filter: { name: string; query: string }, max: number): Promise<"saved" | "too_many">;
  /** Không báo lỗi nếu không phải bộ lọc của người này. */
  remove(profileId: string, id: string): Promise<void>;
}

/** Tin đang viết. `ownerId` luôn là người đang đăng nhập; nháp của người khác coi như không tồn tại. */
export interface ListingDraftStore {
  count(ownerId: string): Promise<number>;
  create(ownerId: string, values: DraftValues): Promise<string>;
  update(ownerId: string, id: string, values: DraftValues): Promise<boolean>;
  find(ownerId: string, id: string): Promise<DraftValues | null>;
  /** Nháp sửa gần nhất trước. */
  list(ownerId: string): Promise<{ id: string; title: string; updatedAt: Date }[]>;
  remove(ownerId: string, id: string): Promise<void>;
  /** Chủ trọ đã có tin cùng địa chỉ, tiêu đề và mô tả, đang chờ duyệt, đang hiển thị, hoặc bị ẩn vì vi phạm. Không phân biệt chữ hoa. */
  hasSame(ownerId: string, listing: Pick<NewListing, "title" | "description" | "houseNumber" | "street" | "ward">): Promise<boolean>;
  /**
   * Chuyển nháp thành tin chờ duyệt và xóa nháp, trong cùng một giao dịch, nên bấm gửi hai lần vẫn chỉ có một tin.
   * `toListing` nhận nội dung nháp mới nhất. Trả về id tin, hoặc null nếu không có nháp hay `toListing` trả về null.
   */
  submit(ownerId: string, id: string, toListing: (values: DraftValues) => NewListing | null): Promise<string | null>;
}
