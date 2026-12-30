import Link from "next/link";

const Logo = () => (
  <svg aria-hidden viewBox="0 0 512 512" className="size-8 shrink-0"><rect width="512" height="512" rx="128" className="fill-brand" /><path d="M256 112 104 244h44v148h80V296h56v96h80V244h44Z" fill="#fff" /></svg>
);

export const NAV_LINKS = [
  // Trên điện thoại thì ẩn cho gọn: tên trang ở bên trái cũng dẫn tới đây.
  { href: "/", label: "Tìm phòng", wideOnly: true },
  { href: "/?xem=ban_do", label: "Bản đồ", wideOnly: false },
];

/** `account` và `signIn` truyền từ ngoài vào vì phần đó cần đọc phiên đăng nhập trên máy chủ. */
export function SiteHeader({ account, signIn }: { account: React.ReactNode; signIn: React.ReactNode }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-x-1 px-4 sm:min-h-20 sm:gap-x-3 sm:px-6">
        {/* Không khóa bề rộng: font của máy rộng quá thì tên xuống hàng, thay vì đẩy cả trang tràn ngang. */}
        <Link href="/" className="mr-auto inline-flex min-h-14 items-center gap-2 leading-tight font-bold tracking-tight text-brand sm:text-lg"><Logo />Phòng trọ TP.HCM</Link>
        {account}
        <nav aria-label="Điều hướng chính" className="flex shrink-0 items-center gap-1">
          {NAV_LINKS.map(({ href, label, wideOnly }) => (
            <Link key={href} href={href} className={`min-h-12 items-center px-1.5 font-medium rounded-full hover:bg-paper sm:inline-flex sm:px-4 ${wideOnly ? "hidden" : "inline-flex"}`}>
              {label}
            </Link>
          ))}
          {signIn}
        </nav>
      </div>
    </header>
  );
}
