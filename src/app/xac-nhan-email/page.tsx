import type { Metadata } from "next";
import { AuthShell } from "../auth-shell";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Xác nhận email | Phòng trọ TP.HCM" };

export default async function VerifyEmailPage({ searchParams }: PageProps<"/xac-nhan-email">) {
  const { ma } = await searchParams;
  return (
    <AuthShell>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Xác nhận email</h1>
      <VerifyForm code={typeof ma === "string" ? ma : ""} />
    </AuthShell>
  );
}
