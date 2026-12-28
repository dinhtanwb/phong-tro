import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isEditable, listingToDraft } from "@/core/listings/edit-listing";
import { getContainer, getOwnListings } from "@/server/container";
import { requirePage } from "../../../require-page";
import { DraftForm } from "../../dang-tin/draft-form";
import { getDraftOptions } from "../../dang-tin/draft-options";
import { RejectionReason } from "../../rejection-reason";
import { editListingAction } from "./actions";

export const metadata: Metadata = { title: "Sửa tin | Phòng trọ TP.HCM" };

export default async function EditListingPage({ params }: PageProps<"/tin-cua-toi/[id]/sua">) {
  const { id } = await params;
  const user = await requirePage("/tin-cua-toi", `/tin-cua-toi/${encodeURIComponent(id)}/sua`);
  const found = await getOwnListings().find(user.id, id);
  if (!found || !isEditable(found.status)) notFound();
  const options = await getDraftOptions();
  const photos = found.detail.imageKeys.map((key) => ({ key, url: getContainer().images.toPublicUrl(key) }));
  return (
    <main className="mx-auto max-w-xl px-4 pt-8 sm:pt-12">
      <Link href="/tin-cua-toi" className="inline-flex min-h-12 items-center font-semibold text-brand underline">Về Tin của tôi</Link>
      <h1 className="text-2xl font-bold">Sửa tin</h1>
      <div className="mt-4 rounded-lg border border-line bg-white p-4">
        <p>{found.status === "published" ? "Đổi giá, phí, địa chỉ, ảnh, tiêu đề, mô tả hoặc nội quy thì tin phải duyệt lại, trong lúc đó người thuê không thấy tin. Đổi chỗ khác thì tin vẫn hiển thị." : "Lưu xong tin sẽ được gửi duyệt."}</p>
        <RejectionReason reason={found.rejectionReason} />
      </div>
      <DraftForm
        key={id} id={id} values={listingToDraft(found.detail, [...options.kitchens, ...options.amenities])} photos={photos} options={options}
        saveLabel={found.status === "published" ? "Lưu thay đổi" : "Lưu và gửi duyệt"} editAction={editListingAction.bind(null, id)}
      />
    </main>
  );
}
