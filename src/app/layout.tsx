import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { siteBase } from "@/server/links";
import { CurrentAccount, SignInLink } from "./account-nav";
import { ALLOW_INDEXING } from "./indexing";
import { OfflineNotice } from "./offline-notice";
import { SavedIds } from "./saved-ids";
import { shareCard, SITE_NAME } from "./share-metadata";
import { SiteHeader } from "./site-header";
import "./globals.css";

// Tải lúc build rồi phục vụ từ chính web này, nên người dùng không phải gọi sang Google.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin", "vietnamese"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  metadataBase: siteBase(),
  title: SITE_NAME,
  description: "Tìm phòng trọ tại TP.HCM cho sinh viên và người đi làm. Dữ liệu minh họa.",
  robots: { index: ALLOW_INDEXING },
  ...shareCard(),
  appleWebApp: { title: "Phòng trọ" },
};

export const viewport: Viewport = { themeColor: "#0b6b57" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={jakarta.variable}>
      <body className="min-h-dvh bg-white font-sans text-ink antialiased">
        <a href="#noi-dung" className="sr-only focus:not-sr-only focus:block focus:bg-white focus:px-4 focus:py-3 focus:text-center focus:font-semibold focus:text-brand focus:-outline-offset-4">
          Tới nội dung chính
        </a>
        {/* Chữ nhỏ trên điện thoại để luôn vừa một dòng: font tạm rộng hơn mà rớt dòng thì cả trang bị xê dịch khi font thật về. */}
        <p className="bg-ink px-4 py-2 text-center text-xs text-white sm:text-sm">
          Bản demo: phòng và chủ trọ không có thật.
        </p>
        <SiteHeader
          account={<Suspense><CurrentAccount /></Suspense>}
          signIn={<Suspense><SignInLink /></Suspense>}
        />
        <OfflineNotice />
        <Suspense><SavedIds /></Suspense>
        {/* Chữ người dùng nhập có thể dài mà không có dấu cách: cho ngắt giữa chừng, để không đẩy trang tràn ngang. */}
        <div id="noi-dung" tabIndex={-1} className="break-words outline-none">{children}</div>
      </body>
    </html>
  );
}
