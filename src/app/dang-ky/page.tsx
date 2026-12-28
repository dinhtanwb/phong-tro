import type { Metadata } from "next";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Đăng ký | Phòng trọ TP.HCM" };

export default function SignUpPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <SignUpForm />
    </main>
  );
}
