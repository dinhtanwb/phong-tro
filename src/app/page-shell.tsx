import Link from "next/link";
import type { UserRole } from "@/core/accounts/roles";
import { Icon } from "./icons";
import { groupsFor, type PrivatePage } from "./private-pages";

/** Chữ bấm được nằm riêng một dòng. */
export const textLink = "inline-flex min-h-12 items-center font-semibold text-ink underline underline-offset-4 hover:text-brand";
/** Thẻ dạng ô bấm được. */
export const tile = "card block p-5 hover:shadow-[0_0_0_1px_var(--color-ink)]";

/** Khung của mọi trang cần đăng nhập. Màn hình rộng có menu bên trái, điện thoại thì dùng menu ở ảnh đại diện. */
export function AccountPage({ page, role, children }: { page: PrivatePage; role: UserRole; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-x-12">
      <nav aria-label="Trang của tài khoản" className="hidden lg:block">
        <div className="sticky top-6 grid gap-6">
          {groupsFor(role).map(({ title, links }) => (
            <div key={title}>
              <p className="px-3 text-xs font-semibold text-muted">{title}</p>
              <ul className="mt-1">
                {links.map(({ href, label, icon }) => (
                  <li key={href}>
                    <Link href={href} aria-current={href === page ? "page" : undefined} className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium hover:bg-paper aria-[current=page]:bg-paper aria-[current=page]:font-semibold">
                      <Icon name={icon} className="size-5" />{label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>
      <div className="min-w-0">{children}</div>
    </main>
  );
}

/** Tiêu đề đầu trang. `children` là đoạn giới thiệu, `action` là nút chính của trang. */
export function PageHeader({ title, action, children }: { title: string; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">{title}</h1>
        {children && <div className="mt-2 max-w-3xl text-muted">{children}</div>}
      </div>
      {action}
    </div>
  );
}

export const SectionTitle = ({ id, children }: { id?: string; children: React.ReactNode }) => <h2 id={id} className="mt-10 text-xl font-bold tracking-tight">{children}</h2>;

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-ink hover:underline"><span aria-hidden>←</span>{children}</Link>;
}

/** Báo việc vừa làm xong. */
export const Notice = ({ children }: { children: React.ReactNode }) => <p role="status" className="mt-5 rounded-2xl bg-tint p-4 font-medium text-brand">{children}</p>;

/** Hàng nút lọc. Điện thoại thì vuốt ngang cho gọn. */
export function PillNav({ label, items }: { label: string; items: { href: string; text: string; isOn: boolean }[] }) {
  return (
    <nav aria-label={label} className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {items.map(({ href, text, isOn }) => (
        <Link
          key={href} href={href} aria-current={isOn ? "page" : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium ${isOn ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}
        >
          {text}
        </Link>
      ))}
    </nav>
  );
}
