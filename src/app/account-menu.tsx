"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { signOutAction } from "./sign-out-action";

interface Props {
  fullName: string;
  email: string;
  initial: string;
  role: string;
  links: { href: string; label: string }[];
}

const itemStyle = "flex min-h-12 w-full cursor-pointer items-center px-4 text-left font-medium hover:bg-paper hover:text-brand";

/** Dùng <details> để vẫn mở được khi JavaScript chưa tải xong. */
export function AccountMenu({ fullName, email, initial, role, links }: Props) {
  const ref = useRef<HTMLDetailsElement>(null);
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
    <details ref={ref} className="relative shrink-0 sm:order-last">
      <summary
        aria-label={`Tài khoản: ${fullName}, ${role}`}
        className="flex min-h-12 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden"
      >
        <span className="rounded-full border border-brand px-2 py-0.5 text-xs font-medium text-brand">{role}</span>
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-brand font-semibold text-white">{initial}</span>
      </summary>
      {/* z cao hơn các nút của bản đồ Leaflet (1000). */}
      <div className="absolute right-0 top-full z-[1100] w-64 overflow-hidden rounded-lg border border-line bg-white shadow-lg">
        <div className="border-b border-line px-4 py-3">
          <p className="break-words font-semibold">{fullName}</p>
          <p className="break-words text-sm text-muted">{email}</p>
        </div>
        {links.map(({ href, label }) => <Link key={href} href={href} onClick={close} className={itemStyle}>{label}</Link>)}
        <form action={signOutAction}><button className={itemStyle}>Đăng xuất</button></form>
      </div>
    </details>
  );
}
