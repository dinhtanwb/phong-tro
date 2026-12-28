import type { Metadata } from "next";
import Link from "next/link";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Tin của tôi | Phòng trọ TP.HCM" };

export default async function MyListingsPage() {
  await requirePage("/tin-cua-toi");
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Tin của tôi</h1>
      <Link href="/tin-cua-toi/dang-tin" className="mt-6 inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Đăng tin mới</Link>
    </main>
  );
}
