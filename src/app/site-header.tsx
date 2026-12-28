import Link from "next/link";

export const NAV_LINKS = [
  { href: "/", label: "Tìm phòng" },
  { href: "/?xem=ban_do", label: "Bản đồ" },
];

/** `accountName` và `account` truyền từ ngoài vào vì phần đó cần đọc phiên đăng nhập trên máy chủ. */
export function SiteHeader({ accountName, account }: { accountName: React.ReactNode; account: React.ReactNode }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 px-4 sm:flex-nowrap">
        <Link href="/" className="shrink-0 py-3 font-bold text-brand sm:mr-auto">Phòng trọ TP.HCM</Link>
        {accountName}
        <nav aria-label="Điều hướng chính" className="flex w-full shrink-0 gap-1 sm:w-auto">
          {NAV_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="inline-flex min-h-12 items-center px-2 font-medium hover:text-brand hover:underline sm:px-3">
              {label}
            </Link>
          ))}
          {account}
        </nav>
      </div>
    </header>
  );
}
