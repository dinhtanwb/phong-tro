import { distanceKm } from "../../core/geo";
import type { ListingFee } from "../../core/listings/fees";
import type { KitchenCode, RoomType, School } from "../../core/listings/types";
import { shortSchoolName } from "../../core/school-name";

/** Quận, huyện cũ: giá phòng trọ thông thường (triệu đồng mỗi tháng) và các phường, xã hiện hành. */
const DISTRICTS: [legacyArea: string, base: number, wards: string[]][] = [
  ["Quận 1", 5.6, ["Phường Sài Gòn", "Phường Tân Định", "Phường Bến Thành", "Phường Cầu Ông Lãnh"]],
  ["Quận 3", 4.9, ["Phường Bàn Cờ", "Phường Xuân Hòa", "Phường Nhiêu Lộc"]],
  ["Quận 4", 4.2, ["Phường Xóm Chiếu", "Phường Khánh Hội", "Phường Vĩnh Hội"]],
  ["Quận 5", 4.2, ["Phường Chợ Quán", "Phường An Đông", "Phường Chợ Lớn"]],
  ["Quận 6", 3.3, ["Phường Bình Tây", "Phường Bình Tiên", "Phường Bình Phú", "Phường Phú Lâm"]],
  ["Quận 7", 4, ["Phường Tân Thuận", "Phường Phú Thuận", "Phường Tân Mỹ", "Phường Tân Hưng"]],
  ["Quận 8", 3.1, ["Phường Chánh Hưng", "Phường Phú Định", "Phường Bình Đông"]],
  ["Quận 10", 4.1, ["Phường Diên Hồng", "Phường Vườn Lài", "Phường Hòa Hưng"]],
  ["Quận 11", 3.6, ["Phường Minh Phụng", "Phường Bình Thới", "Phường Hòa Bình", "Phường Phú Thọ"]],
  ["Quận 12", 2.6, ["Phường Đông Hưng Thuận", "Phường Trung Mỹ Tây", "Phường Tân Thới Hiệp", "Phường Thới An", "Phường An Phú Đông"]],
  ["Quận Bình Tân", 2.8, ["Phường An Lạc", "Phường Bình Tân", "Phường Tân Tạo", "Phường Bình Trị Đông", "Phường Bình Hưng Hòa"]],
  ["Quận Bình Thạnh", 4.3, ["Phường Gia Định", "Phường Bình Thạnh", "Phường Bình Lợi Trung", "Phường Thạnh Mỹ Tây"]],
  ["Quận Gò Vấp", 3.4, ["Phường Hạnh Thông", "Phường An Nhơn", "Phường Gò Vấp", "Phường An Hội Đông", "Phường Thông Tây Hội", "Phường An Hội Tây"]],
  ["Quận Phú Nhuận", 4.5, ["Phường Đức Nhuận", "Phường Cầu Kiệu", "Phường Phú Nhuận"]],
  ["Quận Tân Bình", 4, ["Phường Tân Sơn Hòa", "Phường Tân Sơn Nhất", "Phường Tân Hòa", "Phường Bảy Hiền", "Phường Tân Bình", "Phường Tân Sơn"]],
  ["Quận Tân Phú", 3.4, ["Phường Tây Thạnh", "Phường Tân Sơn Nhì", "Phường Phú Thọ Hòa", "Phường Tân Phú", "Phường Phú Thạnh"]],
  ["TP. Thủ Đức", 3, [
    "Phường Hiệp Bình", "Phường Thủ Đức", "Phường Tam Bình", "Phường Linh Xuân", "Phường Tăng Nhơn Phú", "Phường Long Bình",
    "Phường Long Trường", "Phường Cát Lái", "Phường Bình Trưng", "Phường Phước Long", "Phường An Khánh",
  ]],
  ["Huyện Bình Chánh", 2.2, ["Xã Bình Hưng", "Xã Bình Chánh", "Xã Vĩnh Lộc", "Xã Tân Vĩnh Lộc", "Xã Tân Nhựt"]],
  ["Huyện Hóc Môn", 2, ["Xã Hóc Môn", "Xã Bà Điểm", "Xã Đông Thạnh", "Xã Xuân Thới Sơn"]],
  ["Huyện Nhà Bè", 2.4, ["Xã Nhà Bè", "Xã Hiệp Phước"]],
  ["Huyện Củ Chi", 1.7, ["Xã Củ Chi", "Xã Tân An Hội", "Xã Phú Hòa Đông"]],
  ["TP. Dĩ An", 2.3, ["Phường Dĩ An", "Phường Đông Hòa", "Phường Tân Đông Hiệp"]],
  ["TP. Thuận An", 2.1, ["Phường Thuận An", "Phường Thuận Giao", "Phường Lái Thiêu", "Phường Bình Hòa", "Phường An Phú"]],
  ["TP. Thủ Dầu Một", 2.2, ["Phường Thủ Dầu Một", "Phường Phú Lợi", "Phường Chánh Hiệp"]],
  ["TP. Vũng Tàu", 2.9, ["Phường Vũng Tàu", "Phường Tam Thắng", "Phường Rạch Dừa"]],
  ["TP. Bà Rịa", 2, ["Phường Bà Rịa"]],
];

/** Khu có nhiều trường đại học nên có nhiều phòng hơn. */
const STUDENT_WARDS = [
  "Phường Diên Hồng", "Phường Chợ Quán", "Phường Xuân Hòa", "Phường Thạnh Mỹ Tây", "Phường Hạnh Thông", "Phường Tân Hưng",
  "Phường Thủ Đức", "Phường Linh Xuân", "Phường Tăng Nhơn Phú", "Phường Đông Hòa", "Phường Tây Thạnh", "Phường Phú Lợi",
];

type Kind = {
  type: RoomType; label: string; factor: number; size: [number, number]; people: [number, number]; bedrooms: number;
  /** Tiện ích mà tên loại phòng đã hứa. */
  has?: string[];
};
const FURNISHED = ["air_conditioner", "private_bathroom", "wifi"];
const KINDS: Kind[] = [
  { type: "room", label: "Phòng trọ", factor: 1, size: [14, 24], people: [2, 3], bedrooms: 1 },
  { type: "mini_apartment", label: "Căn hộ mini", factor: 1.5, size: [24, 38], people: [2, 3], bedrooms: 1, has: ["private_bathroom"] },
  { type: "room", label: "Phòng có gác", factor: 1.1, size: [18, 28], people: [2, 4], bedrooms: 1, has: ["mezzanine"] },
  { type: "dorm_bed", label: "Giường ở ghép", factor: 0.4, size: [4, 6], people: [1, 1], bedrooms: 1 },
  { type: "room", label: "Phòng ban công", factor: 1.2, size: [18, 26], people: [2, 3], bedrooms: 1 },
  { type: "mini_apartment", label: "Căn hộ 2 phòng ngủ", factor: 2, size: [40, 58], people: [3, 5], bedrooms: 2, has: ["private_bathroom"] },
  { type: "room", label: "Phòng giá rẻ", factor: 0.72, size: [10, 16], people: [1, 2], bedrooms: 1 },
  { type: "whole_house", label: "Nhà nguyên căn 3 phòng ngủ", factor: 2.9, size: [60, 95], people: [5, 8], bedrooms: 3, has: ["private_bathroom", "free_hours"] },
  { type: "room", label: "Phòng đủ nội thất", factor: 1.35, size: [18, 30], people: [2, 3], bedrooms: 1, has: FURNISHED },
  { type: "mini_apartment", label: "Căn hộ dịch vụ", factor: 1.9, size: [25, 40], people: [2, 2], bedrooms: 1, has: [...FURNISHED, "washing_machine"] },
  { type: "dorm_bed", label: "Giường ký túc xá máy lạnh", factor: 0.5, size: [4, 7], people: [1, 1], bedrooms: 1, has: ["air_conditioner", "wifi"] },
  { type: "whole_house", label: "Nhà nguyên căn 2 phòng ngủ", factor: 2.3, size: [40, 65], people: [4, 6], bedrooms: 2, has: ["private_bathroom", "free_hours"] },
  { type: "room", label: "Phòng khép kín", factor: 1.15, size: [16, 25], people: [2, 3], bedrooms: 1, has: ["private_bathroom"] },
  { type: "mini_apartment", label: "Căn hộ 3 phòng ngủ", factor: 2.7, size: [65, 90], people: [4, 7], bedrooms: 3, has: ["private_bathroom", "air_conditioner"] },
  { type: "mini_apartment", label: "Căn hộ mini có gác", factor: 1.6, size: [28, 42], people: [2, 4], bedrooms: 1, has: ["private_bathroom", "mezzanine"] },
];

export const SAMPLE_AMENITIES = [
  ["wifi", "Wifi"], ["air_conditioner", "Máy lạnh"], ["private_bathroom", "Vệ sinh riêng"], ["mezzanine", "Gác lửng"],
  ["washing_machine", "Máy giặt"], ["parking", "Chỗ để xe"], ["free_hours", "Giờ giấc tự do"],
] as const;

const HOUSE_RULES = [
  "Giữ yên lặng sau 22 giờ", "Không nuôi thú cưng", "Để xe đúng chỗ quy định", "Khách ở lại qua đêm cần báo trước", "Không hút thuốc trong phòng",
  "Đổ rác đúng nơi quy định", "Giữ vệ sinh khu vực chung", "Đóng tiền phòng trước ngày 5 hằng tháng", "Không nấu ăn bằng bếp than", "Báo trước 30 ngày khi trả phòng",
];
const CURFEW = "Khóa cổng sau 23 giờ";

const OWN_ENTRANCE = "Lối đi riêng, không chung với chủ nhà.";
const HIGHLIGHTS = [
  "Phòng thoáng, có cửa sổ đón nắng.", OWN_ENTRANCE, "Nhà mới sơn sửa, sạch sẽ.", "Khu dân cư yên tĩnh, ít xe lớn qua lại.",
  "Gần chợ và cửa hàng tiện lợi.", "Gần trạm xe buýt, đi lại dễ.", "Có camera ở lối ra vào.", "Có chỗ phơi đồ riêng.",
];
const SUITED: Record<RoomType, string[]> = {
  room: ["Phù hợp sinh viên.", "Phù hợp người đi làm.", "Phù hợp sinh viên và người đi làm."],
  dorm_bed: ["Phù hợp sinh viên muốn tiết kiệm.", "Ở chung với người cùng giới, có tủ khóa riêng."],
  mini_apartment: ["Phù hợp cặp đôi hoặc người đi làm.", "Phù hợp gia đình nhỏ."],
  whole_house: ["Phù hợp gia đình hoặc nhóm bạn.", "Có thể ở kết hợp làm việc tại nhà."],
};

export const SAMPLE_COUNT = 600;
const IMAGE_COUNT = 6;
const DAY = 86_400_000;

/** Bộ sinh số cố định để lần nào cũng ra cùng một bộ dữ liệu. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/** Phòng mẫu nằm quanh các trường và tên đường có thật. Mọi chi tiết khác là bịa. */
export function createSampleListings(schools: School[], now: number) {
  const random = createRandom(2026);
  const between = (min: number, max: number) => Math.round(min + random() * (max - min));
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
  const some = <T,>(items: readonly T[], count: number): T[] =>
    items.map((item) => ({ item, order: random() })).toSorted((a, b) => a.order - b.order).slice(0, count).map(({ item }) => item);

  const wards = DISTRICTS.flatMap(([legacyArea, base, names]) =>
    names.map((ward) => {
      const inWard = schools.filter((school) => school.ward === ward && school.streets.length > 0);
      if (inWard.length === 0) throw new Error(`Không có trường nào ở ${ward} để đặt phòng mẫu.`);
      const universities = inWard.filter(({ type }) => type === "dai_hoc");
      return { ward, legacyArea, base, schools: inWard, universities: universities.length ? universities : inWard };
    }),
  );
  const studentWards = wards.filter(({ ward }) => STUDENT_WARDS.includes(ward));

  return Array.from({ length: SAMPLE_COUNT }, (_, i) => {
    // Cứ 4 phòng thì 1 phòng ở khu sinh viên, còn lại rải đều các khu vực.
    const isStudentArea = i % 4 === 3;
    const place = isStudentArea ? studentWards[Math.floor(i / 4) % studentWards.length]! : wards[(i - Math.floor(i / 4)) % wards.length]!;
    const school = pick(isStudentArea ? place.universities : place.schools);
    const kind = pick(KINDS);
    const street = pick(school.streets);
    const latitude = school.latitude + (random() - 0.5) * 0.005;
    const longitude = school.longitude + (random() - 0.5) * 0.005;

    const amenities = SAMPLE_AMENITIES.map(([code]) => code as string).filter(
      (code) => kind.has?.includes(code) || (code !== "mezzanine" && random() < 0.45),
    );
    const kitchens: KitchenCode[] =
      kind.type === "dorm_bed" ? ["kitchen_shared"]
      : kind.type === "room" ? pick<KitchenCode[]>([["kitchen_shared"], ["kitchen_split"], ["kitchen_private"], []])
      : ["kitchen_private", "kitchen_apart"];

    const areaSqm = between(...kind.size);
    const comfort = 1 + (amenities.length - (kind.has?.length ?? 0)) * 0.03;
    const monthlyRent = Math.max(6, Math.round(place.base * kind.factor * comfort * (0.85 + random() * 0.3) * 10)) * 100_000;
    const deposit = Math.round((monthlyRent * pick([0, 0.5, 1, 1, 1, 1, 2])) / 100_000) * 100_000;

    const near = shortSchoolName(school.name);
    const streetLabel = /^(đường|quốc lộ|tỉnh lộ|hương lộ|xa lộ|đại lộ) /iu.test(street) ? street : `đường ${street}`;
    const title = pick([`${kind.label} gần ${near}`, `${kind.label} gần ${near}`, `${kind.label} ${streetLabel}`, `${kind.label} ${areaSqm} m² ở ${place.ward}`]);
    const meters = Math.max(50, Math.round((distanceKm({ latitude, longitude }, school) * 1000) / 50) * 50);
    const description = [
      `${kind.label} ở ${streetLabel}, cách ${near} khoảng ${meters} m theo đường chim bay.`,
      ...some(kitchens.includes("kitchen_shared") ? HIGHLIGHTS.filter((text) => text !== OWN_ENTRANCE) : HIGHLIGHTS, between(1, 3)),
      pick(SUITED[kind.type]),
      "Đây là tin minh họa cho bản demo.",
    ].join(" ");
    const rules = random() < 0.06 ? [] : some(HOUSE_RULES, between(2, 5));
    if (rules.length > 0 && !amenities.includes("free_hours")) rules.push(CURFEW);

    const status = i % 20 === 17 ? ("pending" as const) : i % 20 === 19 ? ("rented" as const) : ("published" as const);
    // Phần lớn tin mới trong một tháng, tin cũ nhất khoảng ba tháng. Cộng i để không có hai tin trùng giờ.
    const createdAt = new Date(now - Math.floor(random() ** 1.6 * 90 * DAY) - i);
    const updatedAt = new Date(createdAt.getTime() + Math.floor(random() * (now - createdAt.getTime())));

    const isHouse = kind.type === "whole_house";
    const fees: ListingFee[] = [
      { type: "electricity", unit: "per_kwh", amount: isHouse ? pick([2500, 2800, 3000]) : pick([3000, 3500, 3800, 4000, 4500]) },
      isHouse || random() < 0.5
        ? { type: "water", unit: "per_m3", amount: pick([12_000, 15_000, 18_000, 20_000, 25_000]) }
        : { type: "water", unit: "per_person", amount: pick([50_000, 80_000, 100_000]) },
    ];
    if (!isHouse) {
      fees.push({ type: "parking", unit: "per_vehicle", amount: pick([0, 0, 50_000, 100_000, 150_000]) });
      if (random() < 0.85) fees.push({ type: "internet", unit: "per_month", amount: pick([0, 50_000, 80_000, 100_000]) });
      if (random() < 0.7) fees.push({ type: "service", unit: "per_month", amount: pick([30_000, 50_000, 100_000, 150_000, 200_000]) });
    }

    const firstImage = between(1, IMAGE_COUNT);
    const images = Array.from({ length: between(3, IMAGE_COUNT) }, (_, k) => `samples/room-${((firstImage + k - 1) % IMAGE_COUNT) + 1}.svg`);

    return {
      listing: {
        title, description, houseRules: rules.join("\n"), roomType: kind.type, monthlyRent, deposit, areaSqm,
        bedrooms: kind.bedrooms, maxOccupants: between(...kind.people),
        street: streetLabel.charAt(0).toUpperCase() + streetLabel.slice(1), ward: place.ward, legacyArea: place.legacyArea,
        latitude, longitude, status, isVerified: status === "published" && random() < 0.4, createdAt, updatedAt,
      },
      fees,
      images,
      amenities: [...amenities, ...kitchens],
    };
  });
}
