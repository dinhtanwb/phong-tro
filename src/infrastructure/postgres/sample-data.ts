import { and, eq, notExists, sql } from "drizzle-orm";
import type { KitchenCode, RoomType } from "../../core/listings/types";
import { shortSchoolName } from "../../core/school-name";
import type { Database } from "./client";
import * as t from "./schema";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

// Tọa độ trường đã đối chiếu với OpenStreetMap ngày 28/12/2026, lệch không quá 0,3 km.
const AREAS = [
  { code: "hcmut", name: "Trường Đại học Bách khoa", campus: "Lý Thường Kiệt", lat: 10.7722, lng: 106.6577, ward: "Phường Diên Hồng", legacy: "Quận 10", streets: ["Lý Thường Kiệt", "Tô Hiến Thành"], base: 3.8 },
  { code: "hcmus", name: "Trường Đại học Khoa học Tự nhiên", campus: "Nguyễn Văn Cừ", lat: 10.7626, lng: 106.6822, ward: "Phường Chợ Quán", legacy: "Quận 5", streets: ["Nguyễn Văn Cừ", "Trần Phú"], base: 4.2 },
  { code: "ueh", name: "Đại học Kinh tế TP.HCM", campus: "Nguyễn Đình Chiểu", lat: 10.7831, lng: 106.6947, ward: "Phường Xuân Hòa", legacy: "Quận 3", streets: ["Nguyễn Đình Chiểu", "Võ Thị Sáu"], base: 4.8 },
  { code: "hutech", name: "Trường Đại học Công nghệ TP.HCM", campus: "Điện Biên Phủ", lat: 10.8018, lng: 106.7147, ward: "Phường Thạnh Mỹ Tây", legacy: "Quận Bình Thạnh", streets: ["Ung Văn Khiêm", "Nguyễn Gia Trí"], base: 4.3 },
  { code: "iuh", name: "Trường Đại học Công nghiệp TP.HCM", campus: "Nguyễn Văn Bảo", lat: 10.8221, lng: 106.6868, ward: "Phường Hạnh Thông", legacy: "Quận Gò Vấp", streets: ["Nguyễn Văn Bảo", "Phạm Ngũ Lão"], base: 3.4 },
  { code: "tdtu", name: "Trường Đại học Tôn Đức Thắng", campus: "Nguyễn Hữu Thọ", lat: 10.7327, lng: 106.6997, ward: "Phường Tân Hưng", legacy: "Quận 7", streets: ["Nguyễn Hữu Thọ", "Lê Văn Lương"], base: 3.9 },
  { code: "hcmute", name: "Trường Đại học Sư phạm Kỹ thuật TP.HCM", campus: "Võ Văn Ngân", lat: 10.8528, lng: 106.7726, ward: "Phường Thủ Đức", legacy: "TP. Thủ Đức", streets: ["Võ Văn Ngân", "Hoàng Diệu 2"], base: 3.1 },
  { code: "uit", name: "Trường Đại học Công nghệ Thông tin", campus: "Linh Trung", lat: 10.87, lng: 106.8031, ward: "Phường Linh Xuân", legacy: "TP. Thủ Đức", streets: ["Hoàng Cầm", "Quốc lộ 1"], base: 2.7 },
];

const AMENITIES = [
  ["wifi", "Wifi"], ["air_conditioner", "Máy lạnh"], ["private_bathroom", "Vệ sinh riêng"], ["mezzanine", "Gác lửng"],
  ["washing_machine", "Máy giặt"], ["parking", "Chỗ để xe"], ["free_hours", "Giờ giấc tự do"],
] as const;

const KITCHENS: [KitchenCode, string][] = [
  ["kitchen_split", "Tách bếp"], ["kitchen_shared", "Bếp chung chủ"],
  ["kitchen_private", "Bếp riêng"], ["kitchen_apart", "Bếp tách phòng ngủ"],
];

/** Căn hộ và nhà có bếp riêng tách phòng ngủ. Phòng trọ thì đa dạng, có phòng không có bếp. */
function kitchensFor(type: RoomType, i: number): KitchenCode[] {
  if (type === "dorm_bed") return ["kitchen_shared"];
  if (type !== "room") return ["kitchen_private", "kitchen_apart"];
  const choices: KitchenCode[][] = [["kitchen_shared"], ["kitchen_split"], ["kitchen_private"], []];
  return choices[i % choices.length]!;
}

const TYPES: { type: RoomType; label: string; factor: number; area: [number, number]; people: number; bedrooms: number }[] = [
  { type: "room", label: "Phòng trọ", factor: 1, area: [14, 24], people: 2, bedrooms: 1 },
  { type: "mini_apartment", label: "Căn hộ mini", factor: 1.5, area: [24, 38], people: 3, bedrooms: 1 },
  { type: "room", label: "Phòng có gác", factor: 1.1, area: [18, 28], people: 3, bedrooms: 1 },
  { type: "dorm_bed", label: "Giường ở ghép", factor: 0.4, area: [4, 6], people: 1, bedrooms: 1 },
  { type: "room", label: "Phòng ban công", factor: 1.2, area: [18, 26], people: 2, bedrooms: 1 },
  { type: "mini_apartment", label: "Căn hộ 2 phòng ngủ", factor: 2, area: [40, 55], people: 4, bedrooms: 2 },
  { type: "whole_house", label: "Nhà nguyên căn 3 phòng ngủ", factor: 2.6, area: [55, 75], people: 6, bedrooms: 3 },
];

const LANDLORDS = ["Cô Hạnh (mẫu)", "Chú Bình (mẫu)", "Chị Thảo (mẫu)", "Anh Khoa (mẫu)", "Bác Lan (mẫu)"];
const HOUSE_RULES = [
  "Giữ yên lặng sau 22 giờ\nKhông nuôi thú cưng\nĐể xe đúng chỗ quy định",
  "Khách ở lại qua đêm cần báo trước\nKhông hút thuốc trong phòng\nĐổ rác đúng nơi quy định",
  "Khóa cổng sau 23 giờ\nGiữ vệ sinh khu vực chung",
];
const LISTING_COUNT = 60;
const SAMPLE_IMAGE_COUNT = 6;

/** Bộ sinh số cố định để lần nào seed cũng ra cùng một bộ dữ liệu. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export async function clearSampleData(tx: Transaction) {
  await tx.delete(t.listings).where(eq(t.listings.isSample, true));
  await tx.delete(t.profiles).where(eq(t.profiles.isSample, true));
}

/** Chạy lại nhiều lần được: chỉ thay dữ liệu mẫu, không đụng dữ liệu thật. */
export async function seedSampleData(db: Database) {
  const random = createRandom(2026);
  const between = (min: number, max: number) => Math.round(min + random() * (max - min));
  const at = <T,>(items: readonly T[], i: number): T => items[i % items.length]!;

  return db.transaction(async (tx) => {
    await clearSampleData(tx);

    await tx.insert(t.amenities).values([...AMENITIES, ...KITCHENS].map(([code, name]) => ({ code, name }))).onConflictDoNothing();
    // Mục "Bếp" chung đã được thay bằng các kiểu bếp. Chỉ xóa khi không còn tin nào dùng.
    await tx.delete(t.amenities).where(
      and(
        eq(t.amenities.code, "kitchen"),
        notExists(tx.select().from(t.listingAmenities).where(eq(t.listingAmenities.amenityCode, t.amenities.code))),
      ),
    );
    await tx
      .insert(t.universities)
      .values(AREAS.map(({ code, name, campus, lat, lng }) => ({ code, name, campus, latitude: lat, longitude: lng })))
      .onConflictDoUpdate({
        target: t.universities.code,
        set: { latitude: sql`excluded.latitude`, longitude: sql`excluded.longitude` },
      });

    // Số 0000 không gọi được, để không làm phiền người thật.
    const owners = await tx
      .insert(t.profiles)
      .values(LANDLORDS.map((fullName, i) => ({ fullName, phone: `0000 000 00${i + 1}`, role: "landlord" as const, isSample: true })))
      .returning({ id: t.profiles.id });

    const now = Date.now();
    const rows = Array.from({ length: LISTING_COUNT }, (_, i) => {
      const area = at(AREAS, i);
      const kind = at(TYPES, i);
      const rent = Math.round((area.base * kind.factor * (0.88 + random() * 0.24)) * 10) * 100_000;
      const status = i % 20 === 17 ? ("pending" as const) : i % 20 === 19 ? ("rented" as const) : ("published" as const);
      const street = at(area.streets, Math.floor(i / AREAS.length));
      const createdAt = new Date(now - i * 9 * 3_600_000);
      return {
        ownerId: at(owners, i).id,
        title: `${kind.label} gần ${shortSchoolName(area.name)}`,
        description: `${kind.label} trên đường ${street}, lối đi riêng, phù hợp sinh viên và người đi làm. Đây là tin minh họa cho bản demo.`,
        houseRules: at(HOUSE_RULES, i),
        roomType: kind.type,
        monthlyRent: rent,
        deposit: rent,
        areaSqm: between(...kind.area),
        bedrooms: kind.bedrooms,
        maxOccupants: kind.people,
        street: `Đường ${street}`,
        ward: area.ward,
        legacyArea: area.legacy,
        latitude: area.lat + (random() - 0.5) * 0.008,
        longitude: area.lng + (random() - 0.5) * 0.008,
        status,
        isVerified: status === "published" && random() < 0.5,
        isSample: true,
        createdAt,
        updatedAt: createdAt,
      };
    });
    const inserted = await tx.insert(t.listings).values(rows).returning({ id: t.listings.id });

    await tx.insert(t.listingFees).values(
      inserted.flatMap(({ id }, i) => [
        { listingId: id, type: "electricity" as const, unit: "per_kwh" as const, amount: at([3500, 3800, 4000], i) },
        i % 2 === 0
          ? { listingId: id, type: "water" as const, unit: "per_m3" as const, amount: at([18_000, 20_000, 25_000], i) }
          : { listingId: id, type: "water" as const, unit: "per_person" as const, amount: at([80_000, 100_000], i) },
        { listingId: id, type: "parking" as const, unit: "per_vehicle" as const, amount: at([0, 100_000, 150_000], i) },
        { listingId: id, type: "internet" as const, unit: "per_month" as const, amount: at([0, 50_000, 100_000], i + 1) },
        { listingId: id, type: "service" as const, unit: "per_month" as const, amount: at([50_000, 100_000, 150_000], i) },
      ]),
    );

    await tx.insert(t.listingImages).values(
      inserted.flatMap(({ id }, i) =>
        [0, 1, 2].map((position) => ({
          listingId: id,
          position,
          storageKey: `samples/room-${((i + position) % SAMPLE_IMAGE_COUNT) + 1}.svg`,
        })),
      ),
    );

    await tx.insert(t.listingAmenities).values(
      inserted.flatMap(({ id }, i) => {
        const codes: string[] = AMENITIES.map(([code]) => code).filter(() => random() < 0.55);
        return [...(codes.length ? codes : ["wifi"]), ...kitchensFor(at(TYPES, i).type, i)].map((amenityCode) => ({ listingId: id, amenityCode }));
      }),
    );

    return { listings: inserted.length, landlords: owners.length };
  });
}
