import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContainer, getDrafts } from "@/server/container";
import { BackLink, Notice, PageHeader } from "../../../page-shell";
import { requirePage } from "../../../require-page";
import { DraftForm } from "../draft-form";
import { getDraftOptions } from "../draft-options";

export const metadata: Metadata = { title: "Viết tiếp tin | Phòng trọ TP.HCM" };

export default async function EditDraftPage({ params, searchParams }: PageProps<"/tin-cua-toi/dang-tin/[id]">) {
  const [{ id }, { da_luu, kiem_tra, sao_chep, thieu_anh }] = await Promise.all([params, searchParams]);
  const user = await requirePage("/tin-cua-toi", `/tin-cua-toi/dang-tin/${encodeURIComponent(id)}`);
  const values = await getDrafts().find(user.id, id);
  if (!values) notFound();
  const photos = values.images.map((key) => ({ key, url: getContainer().images.toPublicUrl(key) }));
  return (
    <main className="mx-auto max-w-5xl px-4 pt-6 sm:pt-10">
      <BackLink href="/tin-cua-toi">Về Tin của tôi</BackLink>
      <PageHeader title="Viết tiếp tin">Bước 1/2: điền thông tin. Ô nào không ghi “không bắt buộc” thì cần điền.</PageHeader>
      {sao_chep === "1" && (
        <Notice>Đã sao chép thông tin và ảnh sang bản nháp mới. Bạn sửa lại những chỗ khác nhau rồi gửi duyệt.
          {Number(thieu_anh) > 0 && ` Có ${Number(thieu_anh)} ảnh không chép được, bạn thêm lại giúp.`}</Notice>
      )}
      <DraftForm key={id} id={id} values={values} photos={photos} options={await getDraftOptions()} justSaved={da_luu === "1"} startChecked={kiem_tra === "1"} />
    </main>
  );
}
