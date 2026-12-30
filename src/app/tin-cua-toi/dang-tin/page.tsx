import type { Metadata } from "next";
import { EMPTY_DRAFT } from "@/core/listings/draft";
import { PostingRulesLink } from "../../posting-rules-link";
import { BackLink, PageHeader } from "../../page-shell";
import { requirePage } from "../../require-page";
import { DraftForm } from "./draft-form";
import { getDraftOptions } from "./draft-options";

export const metadata: Metadata = { title: "Đăng tin | Phòng trọ TP.HCM" };

export default async function NewListingPage() {
  await requirePage("/tin-cua-toi", "/tin-cua-toi/dang-tin");
  return (
    <main className="mx-auto max-w-5xl px-4 pt-6 sm:pt-10">
      <BackLink href="/tin-cua-toi">Về Tin của tôi</BackLink>
      <PageHeader title="Đăng tin">Bước 1/2: điền thông tin. Ô nào không ghi “không bắt buộc” thì cần điền.</PageHeader>
      <PostingRulesLink />
      <DraftForm id={null} values={EMPTY_DRAFT} options={await getDraftOptions()} />
    </main>
  );
}
