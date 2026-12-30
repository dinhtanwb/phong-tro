"use client";

import { useState } from "react";
import { Icon } from "../../icons";
import { zaloUrl, type ListingContact } from "@/core/listings/contact";

const buttonClass = "inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 font-semibold sm:px-5";
const zaloClass = `${buttonClass} border border-ink bg-white text-ink hover:bg-paper`;
const callClass = `${buttonClass} bg-brand text-white`;

export function ContactButtons({ contact }: { contact: ListingContact }) {
  return (
    <div className="mt-5">
      <p className="text-sm text-muted">Chủ trọ: {contact.landlordName}</p>
      <div className="mt-2">{contact.status === "missing" ? <p>Chủ trọ chưa để lại số điện thoại.</p> : <ContactActions contact={contact} />}</div>
    </div>
  );
}

/** Hai nút gọi và nhắn Zalo. */
export function ContactActions({ contact }: { contact: Exclude<ListingContact, { status: "missing" }> }) {
  const [showNotice, setShowNotice] = useState(false);
  return (
    <>
      <div className="flex flex-wrap gap-3">
        {contact.status === "available" ? (
          <>
            <a href={`tel:+84${contact.phone.slice(1)}`} className={callClass}><Icon name="phone" className="size-5" />Gọi {contact.phone}</a>
            <a href={zaloUrl(contact.phone)} target="_blank" rel="noopener noreferrer" className={zaloClass}>Nhắn Zalo</a>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setShowNotice(true)} className={callClass}><Icon name="phone" className="size-5" />Gọi điện</button>
            <button type="button" onClick={() => setShowNotice(true)} className={zaloClass}>Nhắn Zalo</button>
          </>
        )}
      </div>
      <p role="status" className="mt-2 text-sm font-medium empty:hidden">
        {showNotice && "Đây là phòng minh họa, chưa có số liên hệ thật."}
      </p>
    </>
  );
}
