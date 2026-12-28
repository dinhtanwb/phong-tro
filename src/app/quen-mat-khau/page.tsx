import type { Metadata } from "next";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Quên mật khẩu | Phòng trọ TP.HCM" };

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Quên mật khẩu</h1>
      <ForgotForm />
    </main>
  );
}
