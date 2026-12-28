import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/session";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Đăng nhập | Phòng trọ TP.HCM" };

export default async function SignInPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <SignInForm />
    </main>
  );
}
