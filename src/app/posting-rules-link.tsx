import Link from "next/link";

/** Mở thẻ mới, để không mất chữ đang gõ trong form. */
export function PostingRulesLink() {
  return <Link href="/quy-dinh-dang-tin" target="_blank" className="inline-flex min-h-12 items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Quy định đăng tin (mở thẻ mới)</Link>;
}
