import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isEditable, listingToDraft } from "@/core/listings/edit-listing";
import type { ListingStatus } from "@/core/listings/types";
import { getContainer, getOwnListings } from "@/server/container";
import { requirePage } from "../../../require-page";
import { DraftForm } from "../../dang-tin/draft-form";
import { getDraftOptions } from "../../dang-tin/draft-options";
import { RejectionReason } from "../../rejection-reason";
import { editListingAction } from "./actions";

export const metadata: Metadata = { title: "Sửa tin | Phòng trọ TP.HCM" };

const REVIEWED = "Đổi giá, phí, địa chỉ, ảnh, tiêu đề, mô tả hoặc nội quy thì tin phải duyệt lại";
const notes: Partial<Record<ListingStatus, string>> = {
  published: `${REVIEWED}, trong lúc đó người thuê không thấy tin. Đổi chỗ khác thì tin vẫn hiển thị.`,
  hidden: `${REVIEWED}, duyệt xong tin sẽ tự hiện với người thuê. Đổi chỗ khác thì tin vẫn ẩn.`,
};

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
        <p>{notes[found.status] ?? "Lưu xong tin sẽ được gửi duyệt."}</p>
        {found.detail.isVerified && <p className="mt-2">Tin đang có nhãn Đã xác minh. Đổi phường, tên đường hoặc số nhà thì nhãn bị gỡ, phải kiểm tra lại.</p>}
        <RejectionReason reason={found.rejectionReason} />
      </div>
      <DraftForm
        key={id} id={id} values={listingToDraft(found.detail, [...options.kitchens, ...options.amenities])} photos={photos} options={options}
        saveLabel={notes[found.status] ? "Lưu thay đổi" : "Lưu và gửi duyệt"} editAction={editListingAction.bind(null, id)}
      />
    </main>
  );
}
