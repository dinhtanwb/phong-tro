import type { Metadata } from "next";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Tin của tôi | Phòng trọ TP.HCM" };

export default async function MyListingsPage() {
  await requirePage("/tin-cua-toi");
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Tin của tôi</h1>
      <p className="mt-2 text-muted">Phần đăng tin đang được xây dựng. Tin bạn đăng sẽ hiện ở đây.</p>
    </main>
  );
}
