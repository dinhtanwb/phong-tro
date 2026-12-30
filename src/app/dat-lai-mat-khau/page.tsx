import type { Metadata } from "next";
import { AuthShell } from "../auth-shell";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Đặt mật khẩu mới | Phòng trọ TP.HCM" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/dat-lai-mat-khau">) {
  const { ma } = await searchParams;
  return (
    <AuthShell>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Đặt mật khẩu mới</h1>
      <ResetForm code={typeof ma === "string" ? ma : ""} />
    </AuthShell>
  );
}
