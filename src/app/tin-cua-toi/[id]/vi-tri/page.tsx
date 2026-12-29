import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pointOf } from "@/core/geo";
import { areaInfo } from "@/core/listings/area-info";
import { isLocatable } from "@/core/listings/set-location";
import { getContainer, getOwnListings } from "@/server/container";
import { requirePage } from "../../../require-page";
import { LocationForm } from "./location-form";

export const metadata: Metadata = { title: "Ghim vị trí | Phòng trọ TP.HCM" };

export default async function LocationPage({ params }: PageProps<"/tin-cua-toi/[id]/vi-tri">) {
  const { id } = await params;
  const user = await requirePage("/tin-cua-toi", `/tin-cua-toi/${encodeURIComponent(id)}/vi-tri`);
  const found = await getOwnListings().find(user.id, id);
  if (!found || !isLocatable(found.status)) notFound();
  const { title, houseNumber, street, ward } = found.detail;
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <Link href="/tin-cua-toi" className="inline-flex min-h-12 items-center font-semibold text-brand underline">Về Tin của tôi</Link>
      <h1 className="text-2xl font-bold">Ghim vị trí</h1>
      <p className="mt-2 break-words font-medium">{title}</p>
      <p className="break-words text-muted">{[houseNumber, street].filter(Boolean).join(" ")}, {ward}</p>
      <p className="mt-3">Bấm vào chỗ có phòng trên bản đồ. Ghim xong, người thuê thấy phòng trên bản đồ và tìm được theo trường gần đó. Tin không phải duyệt lại.</p>
      <LocationForm id={id} initial={pointOf(found.detail)} center={areaInfo(getContainer(), ward)?.center ?? null} />
    </main>
  );
}
