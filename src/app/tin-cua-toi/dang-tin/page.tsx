import type { Metadata } from "next";
import { EMPTY_DRAFT } from "@/core/listings/draft";
import { PostingRulesLink } from "../../posting-rules-link";
import { requirePage } from "../../require-page";
import { DraftForm } from "./draft-form";
import { getDraftOptions } from "./draft-options";

export const metadata: Metadata = { title: "Đăng tin | Phòng trọ TP.HCM" };

export default async function NewListingPage() {
  await requirePage("/tin-cua-toi", "/tin-cua-toi/dang-tin");
  return (
    <main className="mx-auto max-w-xl px-4 pt-8 sm:pt-12">
      <h1 className="text-2xl font-bold">Đăng tin</h1>
      <PostingRulesLink />
      <DraftForm id={null} values={EMPTY_DRAFT} options={await getDraftOptions()} />
    </main>
  );
}
