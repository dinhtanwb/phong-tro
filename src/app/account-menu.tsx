"use client";

import Link from "next/link";
import { useRef } from "react";
import { Icon, type IconName } from "./icons";
import { signOutAction } from "./sign-out-action";
import { useCloseDetails } from "./use-close-details";

interface Props {
  fullName: string;
  email: string;
  initial: string;
  role: string;
  /** `news`: có điều mới ở trang đó, hiện cạnh tên trang và thành chấm đỏ trên avatar. */
  links: { href: string; label: string; icon: IconName; news?: string }[];
}

const itemStyle = "flex min-h-12 w-full cursor-pointer items-center gap-3 px-4 text-left font-medium hover:bg-paper";

/** Dùng <details> để vẫn mở được khi JavaScript chưa tải xong. */
export function AccountMenu({ fullName, email, initial, role, links }: Props) {
  const ref = useRef<HTMLDetailsElement>(null);
  const news = links.find((link) => link.news)?.news;
  const { close, onBlur } = useCloseDetails(ref);

  return (
    <details ref={ref} onBlur={onBlur} className="relative order-last shrink-0">
      <summary
        aria-label={`Tài khoản: ${fullName}, ${role}${news ? `, tin đã lưu có ${news}` : ""}`}
        className="flex min-h-12 min-w-12 cursor-pointer list-none justify-end items-center gap-2 [&::-webkit-details-marker]:hidden"
      >
        <span className="hidden rounded-full border border-line px-2.5 py-0.5 text-xs font-medium sm:inline">{role}</span>
        <span className="relative inline-flex size-9 items-center justify-center rounded-full bg-brand font-semibold text-white">
          {initial}
          {news && <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-white bg-red-600" />}
        </span>
      </summary>
      {/* z cao hơn các nút của bản đồ Leaflet (1000). */}
      <div className="absolute right-0 top-full z-[1100] max-h-[80dvh] w-72 overflow-y-auto rounded-2xl border border-line bg-white shadow-xl">
        <div className="border-b border-line px-4 py-3">
          <p className="break-words font-semibold">{fullName}</p>
          <p className="break-words text-sm text-muted">{email}</p>
          <p className="text-sm font-medium text-brand sm:hidden">{role}</p>
        </div>
        {links.map((link) => (
          <Link key={link.href} href={link.href} onClick={close} className={itemStyle}>
            <Icon name={link.icon} className="size-5" />{link.label}{link.news && <span className="ml-auto text-sm font-semibold text-red-700">{link.news}</span>}
          </Link>
        ))}
        <form action={signOutAction}><button className={itemStyle}>Đăng xuất</button></form>
      </div>
    </details>
  );
}
