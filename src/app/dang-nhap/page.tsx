import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/session";
import { safeReturnPath } from "../return-path";
import { AuthShell } from "../auth-shell";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Đăng nhập | Phòng trọ TP.HCM" };

export default async function SignInPage({ searchParams }: PageProps<"/dang-nhap">) {
  const returnPath = safeReturnPath((await searchParams).tiep);
  if (await getCurrentUser()) redirect(returnPath);
  return (
    <AuthShell>
      <SignInForm returnPath={returnPath} />
    </AuthShell>
  );
}
