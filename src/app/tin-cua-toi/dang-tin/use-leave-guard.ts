"use client";

import { useEffect, type RefObject } from "react";

type Click = Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">;
type Target = Pick<HTMLAnchorElement, "href" | "target"> & { hasDownload?: boolean };

/** Bấm link này thì trang đang mở có bị thay không. Mở thẻ mới, tải tệp hoặc cuộn trong trang thì không. */
export function leavesPage(click: Click, link: Target, current: string): boolean {
  if (click.button !== 0 || click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return false;
  if ((link.target && link.target !== "_self") || link.hasDownload || !/^https?:/.test(link.href)) return false;
  const withoutHash = (url: string) => url.split("#")[0];
  return !(link.href.includes("#") && withoutHash(link.href) === withoutHash(current));
}

/** Có thay đổi chưa lưu thì hỏi lại trước khi đóng, tải lại trang hoặc bấm link sang trang khác. */
export function useLeaveGuard(isDirty: RefObject<boolean>) {
  useEffect(() => {
    const onUnload = (event: BeforeUnloadEvent) => {
      if (isDirty.current) event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!isDirty.current || !link || !leavesPage(event, { href: link.href, target: link.target, hasDownload: link.hasAttribute("download") }, window.location.href)) return;
      if (window.confirm("Bạn có thay đổi chưa lưu, rời trang này sẽ mất. Vẫn rời trang?")) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", onUnload);
    // Bắt trước khi Next.js nhận cú bấm và chuyển trang.
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("click", onClick, true);
    };
  }, [isDirty]);
}
