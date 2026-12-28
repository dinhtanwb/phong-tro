import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContainer, getDrafts } from "@/server/container";
import { requirePage } from "../../../require-page";
import { DraftForm } from "../draft-form";
import { getDraftOptions } from "../draft-options";

export const metadata: Metadata = { title: "Viết tiếp tin | Phòng trọ TP.HCM" };

export default async function EditDraftPage({ params, searchParams }: PageProps<"/tin-cua-toi/dang-tin/[id]">) {
  const [{ id }, { da_luu, kiem_tra, nhan_ban }] = await Promise.all([params, searchParams]);
  const user = await requirePage("/tin-cua-toi", `/tin-cua-toi/dang-tin/${encodeURIComponent(id)}`);
  const values = await getDrafts().find(user.id, id);
  if (!values) notFound();
  const photos = values.images.map((key) => ({ key, url: getContainer().images.toPublicUrl(key) }));
  return (
    <main className="mx-auto max-w-xl px-4 pt-8 sm:pt-12">
      <h1 className="text-2xl font-bold">Đăng tin</h1>
      {nhan_ban === "1" && (
        <p role="status" className="mt-4 rounded-lg border border-brand bg-white p-4 font-medium text-brand">Đã chép thông tin sang bản nháp mới. Bạn thêm ảnh của phòng này và sửa lại chỗ khác nhau.</p>
      )}
      <DraftForm key={id} id={id} values={values} photos={photos} options={await getDraftOptions()} justSaved={da_luu === "1"} startChecked={kiem_tra === "1"} />
    </main>
  );
}
