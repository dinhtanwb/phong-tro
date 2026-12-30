"use client";

import { useRef } from "react";
import { Icon } from "../icons";
import { useCloseDetails } from "../use-close-details";

/** Các việc ít dùng của một tin. `name` để trình đọc màn hình phân biệt các menu giống nhau. */
export function MoreMenu({ name, children }: { name: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const { onBlur } = useCloseDetails(ref);
  return (
    <details ref={ref} onBlur={onBlur} className="group relative ml-auto">
      <summary aria-label={`Thêm việc khác với tin ${name}`} className="flex min-h-12 cursor-pointer list-none items-center gap-1 px-3 font-semibold hover:underline [&::-webkit-details-marker]:hidden">
        Thêm <Icon name="down" className="size-5 group-open:rotate-180" />
      </summary>
      <div className="absolute right-0 top-full z-20 w-60 text-base rounded-2xl border border-line bg-white shadow-lg *:border-b *:border-line *:last:border-b-0 [&_a]:w-full [&_a]:px-4 [&_button]:w-full [&_button]:px-4 [&_button]:text-left">
        {children}
      </div>
    </details>
  );
}
