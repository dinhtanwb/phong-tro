import type { Metadata } from "next";
import Link from "next/link";
import { EMPTY_DRAFT } from "@/core/listings/draft";
import { PostingRulesLink } from "../../posting-rules-link";
import { requirePage } from "../../require-page";
import { DraftForm } from "./draft-form";
import { getDraftOptions } from "./draft-options";

export const metadata: Metadata = { title: "Đăng tin | Phòng trọ TP.HCM" };

export default async function NewListingPage() {
  await requirePage("/tin-cua-toi", "/tin-cua-toi/dang-tin");
  return (
    <main className="mx-auto max-w-xl px-4 pt-4 sm:pt-8">
      <Link href="/tin-cua-toi" className="inline-flex min-h-12 items-center font-semibold text-brand underline">Về Tin của tôi</Link>
      <h1 className="text-2xl font-bold">Đăng tin</h1>
      <p className="mt-1 text-muted">Bước 1/2: điền thông tin. Ô nào không ghi “không bắt buộc” thì cần điền.</p>
      <PostingRulesLink />
      <DraftForm id={null} values={EMPTY_DRAFT} options={await getDraftOptions()} />
    </main>
  );
}
