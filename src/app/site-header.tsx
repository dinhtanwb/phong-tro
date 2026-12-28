import Link from "next/link";

export const NAV_LINKS = [
  { href: "/", label: "Tìm phòng" },
  { href: "/?xem=ban_do", label: "Bản đồ" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 px-4">
        <Link href="/" className="py-3 font-bold text-brand">Phòng trọ TP.HCM</Link>
        <nav aria-label="Điều hướng chính" className="flex gap-1">
          {NAV_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="inline-flex min-h-12 items-center px-2 font-medium hover:text-brand hover:underline sm:px-3">
              {label}
            </Link>
          ))}
          <Link href="/dang-ky" className="inline-flex min-h-12 items-center px-2 font-medium text-brand hover:underline sm:px-3">Đăng ký</Link>
        </nav>
      </div>
    </header>
  );
}
