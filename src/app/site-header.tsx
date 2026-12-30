import Link from "next/link";

export const NAV_LINKS = [
  // Trên điện thoại thì ẩn cho gọn: tên trang ở bên trái cũng dẫn tới đây.
  { href: "/", label: "Tìm phòng", wideOnly: true },
  { href: "/?xem=ban_do", label: "Bản đồ", wideOnly: false },
];

/** `account` và `signIn` truyền từ ngoài vào vì phần đó cần đọc phiên đăng nhập trên máy chủ. */
export function SiteHeader({ account, signIn }: { account: React.ReactNode; signIn: React.ReactNode }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-x-1 px-4 sm:gap-x-3">
        {/* Không khóa bề rộng: font của máy rộng quá thì tên xuống hàng, thay vì đẩy cả trang tràn ngang. */}
        <Link href="/" className="mr-auto inline-flex min-h-12 items-center font-bold text-brand">Phòng trọ TP.HCM</Link>
        {account}
        <nav aria-label="Điều hướng chính" className="flex shrink-0 gap-1">
          {NAV_LINKS.map(({ href, label, wideOnly }) => (
            <Link key={href} href={href} className={`min-h-12 items-center px-1.5 font-medium hover:text-brand hover:underline sm:inline-flex sm:px-3 ${wideOnly ? "hidden" : "inline-flex"}`}>
              {label}
            </Link>
          ))}
          {signIn}
        </nav>
      </div>
    </header>
  );
}
