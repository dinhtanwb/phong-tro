import { and, eq, notExists } from "drizzle-orm";
import type { KitchenCode } from "../../core/listings/types";
import { createSchoolDirectory } from "../areas/school-directory";
import type { Database } from "./client";
import { createSampleListings, SAMPLE_AMENITIES } from "./sample-listings";
import * as t from "./schema";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

const KITCHENS: [KitchenCode, string][] = [
  ["kitchen_split", "Tách bếp"], ["kitchen_shared", "Bếp chung chủ"],
  ["kitchen_private", "Bếp riêng"], ["kitchen_apart", "Bếp tách phòng ngủ"],
];

const LANDLORDS = ["Cô", "Chú", "Chị", "Anh", "Bác"].flatMap((title) =>
  ["Hạnh", "Bình", "Thảo", "Khoa", "Lan", "Minh", "Phúc", "Yến"].map((name) => `${title} ${name} (mẫu)`),
);

export async function clearSampleData(tx: Transaction) {
  await tx.delete(t.listings).where(eq(t.listings.isSample, true));
  await tx.delete(t.profiles).where(eq(t.profiles.isSample, true));
}

/** Chạy lại nhiều lần được: chỉ thay dữ liệu mẫu, không đụng dữ liệu thật. */
export async function seedSampleData(db: Database) {
  const samples = createSampleListings(createSchoolDirectory().all(), Date.now());

  return db.transaction(async (tx) => {
    await clearSampleData(tx);

    await tx.insert(t.amenities).values([...SAMPLE_AMENITIES, ...KITCHENS].map(([code, name]) => ({ code, name }))).onConflictDoNothing();
    // Mục "Bếp" chung đã được thay bằng các kiểu bếp. Chỉ xóa khi không còn tin nào dùng.
    await tx.delete(t.amenities).where(
      and(
        eq(t.amenities.code, "kitchen"),
        notExists(tx.select().from(t.listingAmenities).where(eq(t.listingAmenities.amenityCode, t.amenities.code))),
      ),
    );
    // Số 0000 không gọi được, để không làm phiền người thật.
    const owners = await tx
      .insert(t.profiles)
      .values(LANDLORDS.map((fullName, i) => ({ fullName, phone: `0000 000 ${String(i + 1).padStart(3, "0")}`, role: "landlord" as const, isSample: true })))
      .returning({ id: t.profiles.id });

    const inserted = await tx
      .insert(t.listings)
      .values(samples.map(({ listing }, i) => ({ ...listing, ownerId: owners[i % owners.length]!.id, isSample: true })))
      .returning({ id: t.listings.id });
    const withId = samples.map((sample, i) => ({ ...sample, listingId: inserted[i]!.id }));

    await tx.insert(t.listingFees).values(withId.flatMap(({ listingId, fees }) => fees.map((fee) => ({ listingId, ...fee }))));
    await tx.insert(t.listingImages).values(withId.flatMap(({ listingId, images }) => images.map((storageKey, position) => ({ listingId, position, storageKey }))));
    await tx.insert(t.listingAmenities).values(withId.flatMap(({ listingId, amenities }) => amenities.map((amenityCode) => ({ listingId, amenityCode }))));

    return { listings: inserted.length, landlords: owners.length };
  });
}
