import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/session";
import { safeReturnPath } from "../return-path";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Đăng nhập | Phòng trọ TP.HCM" };

export default async function SignInPage({ searchParams }: PageProps<"/dang-nhap">) {
  const returnPath = safeReturnPath((await searchParams).tiep);
  if (await getCurrentUser()) redirect(returnPath);
  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <SignInForm returnPath={returnPath} />
    </main>
  );
}
