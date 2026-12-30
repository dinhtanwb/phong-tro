"use client";

import { useEffect, type RefObject } from "react";

/** Menu dùng <details>: bấm ra ngoài, bấm Esc hoặc Tab ra khỏi menu thì đóng lại. Trả về hàm đóng và hàm gắn vào onBlur. */
export function useCloseDetails(ref: RefObject<HTMLDetailsElement | null>) {
  const close = () => ref.current?.removeAttribute("open");
  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) ref.current?.removeAttribute("open");
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !ref.current?.open) return;
      ref.current.removeAttribute("open");
      ref.current.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref]);
  const onBlur = ({ relatedTarget }: React.FocusEvent) => {
    if (relatedTarget && !ref.current?.contains(relatedTarget)) close();
  };
  return { close, onBlur };
}
