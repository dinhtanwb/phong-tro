import type { Metadata } from "next";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Xác nhận email | Phòng trọ TP.HCM" };

export default async function VerifyEmailPage({ searchParams }: PageProps<"/xac-nhan-email">) {
  const { ma } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Xác nhận email</h1>
      <VerifyForm code={typeof ma === "string" ? ma : ""} />
    </main>
  );
}
