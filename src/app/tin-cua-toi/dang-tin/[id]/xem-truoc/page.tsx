import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { previewDraft } from "@/core/listings/preview-draft";
import { missingRequirements, type Requirement } from "@/core/listings/submit-draft";
import { getContainer, getDrafts } from "@/server/container";
import { ListingView } from "../../../../phong/[id]/listing-view";
import { PostingRulesLink } from "../../../../posting-rules-link";
import { requirePage } from "../../../../require-page";
import { SubmitForm } from "./submit-form";

export const metadata: Metadata = { title: "Xem trước tin | Phòng trọ TP.HCM" };

const requirementTexts: Record<Requirement, string> = {
  email: "Xác nhận email của bạn",
  phone: "Thêm số điện thoại để người thuê liên hệ",
};

export default async function PreviewPage({ params }: PageProps<"/tin-cua-toi/dang-tin/[id]/xem-truoc">) {
  const { id } = await params;
  const editPath = `/tin-cua-toi/dang-tin/${encodeURIComponent(id)}`;
  const user = await requirePage("/tin-cua-toi", `${editPath}/xem-truoc`);
  const { images, listings, places, wards } = getContainer();
  const [values, amenities] = await Promise.all([getDrafts().find(user.id, id), listings.findAmenities()]);
  if (!values) notFound();
  const listing = previewDraft({ images, places, amenities, wards: wards.wardNames() }, user, id, values);
  if (!listing) redirect(`${editPath}?kiem_tra=1`);
  const missing = missingRequirements(user);

  return (
    <main className="mx-auto max-w-4xl px-4 pt-6 sm:pt-10">
      <h1 className="text-lg font-bold">Xem trước tin</h1>
      <p className="mt-1 text-muted">Bước 2/2: xem lại rồi gửi duyệt. Người thuê sẽ thấy tin của bạn như dưới đây, sau khi tin được duyệt.</p>
      <PostingRulesLink />
      {missing.length > 0 && (
        <div className="mt-4 rounded-lg border border-line bg-white p-4">
          <p className="font-semibold">Còn việc cần làm trước khi gửi duyệt:</p>
          <ul className="mt-1 list-disc pl-5">{missing.map((item) => <li key={item}>{requirementTexts[item]}</li>)}</ul>
          <p className="mt-2 text-sm text-muted">Bản nháp đã được lưu, làm xong bạn vào Tin của tôi để gửi tiếp.</p>
        </div>
      )}
      <ListingView listing={listing} isPreview />
      {/* z cao hơn các lớp của bản đồ. */}
      <div className="bottom-bar sticky bottom-0 z-10 -mx-4 mt-8 grid grid-cols-2 gap-3 border-t border-line bg-paper px-4 py-3">
        <Link href={editPath} className="grid h-12 place-items-center rounded-lg border border-brand bg-white px-3 font-semibold text-brand">Sửa lại</Link>
        {missing.length === 0 ? <SubmitForm id={id} />
          : <Link href="/tai-khoan" className="grid h-12 place-items-center rounded-lg bg-brand px-3 font-semibold text-white">Mở Tài khoản</Link>}
      </div>
    </main>
  );
}
