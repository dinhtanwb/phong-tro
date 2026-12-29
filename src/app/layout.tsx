import type { Metadata } from "next";
import { Suspense } from "react";
import { CurrentAccount, SignInLink } from "./account-nav";
import { SavedIds } from "./saved-ids";
import { SiteHeader } from "./site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Phòng trọ TP.HCM (bản demo)",
  description: "Tìm phòng trọ tại TP.HCM cho sinh viên và người đi làm. Dữ liệu minh họa.",
  robots: { index: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-dvh bg-paper font-sans text-ink antialiased">
        <p className="bg-ink px-4 py-2 text-center text-sm text-white">
          Dữ liệu minh họa: các phòng và chủ trọ ở đây không có thật.
        </p>
        <SiteHeader
          account={<Suspense><CurrentAccount /></Suspense>}
          signIn={<Suspense><SignInLink /></Suspense>}
        />
        <Suspense><SavedIds /></Suspense>
        {children}
      </body>
    </html>
  );
}
