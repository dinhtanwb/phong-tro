"use client";

import { useEffect, useRef, useState } from "react";
import type { ListingContact } from "@/core/listings/contact";
import { formatVnd } from "../../labels";
import { ContactActions } from "./contact-buttons";

/** Trên điện thoại, cuộn qua khung liên hệ (`children`) thì hiện thanh dính đáy, để lúc nào cũng gọi được ngay. */
export function ContactBar({ contact, rent, children }: { contact: ListingContact; rent: number; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [isPassed, setIsPassed] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setIsPassed(!entry!.isIntersecting && entry!.boundingClientRect.top < 0));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={box}>{children}</div>
      {isPassed && contact.status !== "missing" && (
        <div className="bottom-bar fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <p className="mb-2 font-bold">{formatVnd(rent)}<span className="text-sm font-normal text-muted">/tháng</span></p>
          <ContactActions contact={contact} />
        </div>
      )}
    </>
  );
}
