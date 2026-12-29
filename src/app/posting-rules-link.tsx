import Link from "next/link";

/** Mở thẻ mới, để không mất chữ đang gõ trong form. */
export function PostingRulesLink() {
  return <Link href="/quy-dinh-dang-tin" target="_blank" className="inline-flex min-h-12 items-center font-medium text-brand underline">Quy định đăng tin (mở thẻ mới)</Link>;
}
