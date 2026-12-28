import type { Metadata } from "next";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Đặt mật khẩu mới | Phòng trọ TP.HCM" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/dat-lai-mat-khau">) {
  const { ma } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Đặt mật khẩu mới</h1>
      <ResetForm code={typeof ma === "string" ? ma : ""} />
    </main>
  );
}
