import type { Metadata } from "next";
import { AuthShell } from "../auth-shell";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Quên mật khẩu | Phòng trọ TP.HCM" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Quên mật khẩu</h1>
      <ForgotForm />
    </AuthShell>
  );
}
