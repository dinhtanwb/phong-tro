"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { signOutAction } from "./sign-out-action";

interface Props {
  fullName: string;
  email: string;
  initial: string;
  role: string;
  /** `news`: có điều mới ở trang đó, hiện cạnh tên trang và thành chấm đỏ trên avatar. */
  links: { href: string; label: string; news?: string }[];
}

const itemStyle = "flex min-h-12 w-full cursor-pointer items-center px-4 text-left font-medium hover:bg-paper hover:text-brand";

/** Dùng <details> để vẫn mở được khi JavaScript chưa tải xong. */
export function AccountMenu({ fullName, email, initial, role, links }: Props) {
  const ref = useRef<HTMLDetailsElement>(null);
  const news = links.find((link) => link.news)?.news;
  const close = () => ref.current?.removeAttribute("open");

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !ref.current?.open) return;
      close();
      ref.current.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <details
      ref={ref} className="relative shrink-0 sm:order-last"
      // Bấm Tab ra khỏi menu thì đóng lại, để menu không che trang.
      onBlur={({ relatedTarget }) => { if (relatedTarget && !ref.current?.contains(relatedTarget)) close(); }}
    >
      <summary
        aria-label={`Tài khoản: ${fullName}, ${role}${news ? `, tin đã lưu có ${news}` : ""}`}
        className="flex min-h-12 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden"
      >
        <span className="rounded-full border border-brand px-2 py-0.5 text-xs font-medium text-brand">{role}</span>
        <span className="relative inline-flex size-9 items-center justify-center rounded-full bg-brand font-semibold text-white">
          {initial}
          {news && <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-white bg-red-600" />}
        </span>
      </summary>
      {/* z cao hơn các nút của bản đồ Leaflet (1000). */}
      <div className="absolute right-0 top-full z-[1100] w-64 overflow-hidden rounded-lg border border-line bg-white shadow-lg">
        <div className="border-b border-line px-4 py-3">
          <p className="break-words font-semibold">{fullName}</p>
          <p className="break-words text-sm text-muted">{email}</p>
        </div>
        {links.map((link) => (
          <Link key={link.href} href={link.href} onClick={close} className={itemStyle}>
            {link.label}{link.news && <span className="ml-auto text-sm font-semibold text-red-700">{link.news}</span>}
          </Link>
        ))}
        <form action={signOutAction}><button className={itemStyle}>Đăng xuất</button></form>
      </div>
    </details>
  );
}
