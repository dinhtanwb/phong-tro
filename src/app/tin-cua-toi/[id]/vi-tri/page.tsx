import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pointOf } from "@/core/geo";
import { areaInfo } from "@/core/listings/area-info";
import { isLocatable } from "@/core/listings/set-location";
import { getContainer, getOwnListings } from "@/server/container";
import { BackLink, PageHeader } from "../../../page-shell";
import { requirePage } from "../../../require-page";
import { LocationForm } from "./location-form";

export const metadata: Metadata = { title: "Ghim vị trí | Phòng trọ TP.HCM" };

export default async function LocationPage({ params }: PageProps<"/tin-cua-toi/[id]/vi-tri">) {
  const { id } = await params;
  const user = await requirePage("/tin-cua-toi", `/tin-cua-toi/${encodeURIComponent(id)}/vi-tri`);
  const found = await getOwnListings().find(user.id, id);
  if (!found || !isLocatable(found.status)) notFound();
  const { title, houseNumber, street, ward } = found.detail;
  const saved = pointOf(found.detail);
  const suggested = saved ? null : getContainer().places.locate(found.detail);
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <BackLink href="/tin-cua-toi">Về Tin của tôi</BackLink>
      <PageHeader title="Ghim vị trí" />
      <p className="mt-2 break-words font-medium">{title}</p>
      <p className="break-words text-muted">{[houseNumber, street].filter(Boolean).join(" ")}, {ward}</p>
      <p className="mt-3">{saved || suggested ? "Ghim được đặt sẵn theo địa chỉ nên có thể lệch. Bạn kiểm tra, chỉnh lại cho đúng rồi bấm Lưu vị trí." : "Không tìm thấy đường này trên bản đồ. Bạn bấm vào chỗ có phòng để đặt ghim."} Tin không phải duyệt lại.</p>
      <LocationForm id={id} initial={saved ?? suggested} center={areaInfo(getContainer(), ward)?.center ?? null} />
    </main>
  );
}
