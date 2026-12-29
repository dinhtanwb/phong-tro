"use client";

import { useRef, useState } from "react";
import { Photo } from "../../photo";
import { LockableButton } from "../../lockable-button";

const navClass = "h-12 rounded-lg bg-white/15 px-5 font-semibold text-white hover:bg-white/25 aria-disabled:opacity-40";

export function Gallery({ urls }: { urls: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  function goTo(index: number, behavior: ScrollBehavior) {
    strip.current?.scrollTo({ left: index * strip.current.clientWidth, behavior });
  }
  function open(index: number) {
    dialog.current?.showModal();
    setCurrent(index);
    goTo(index, "instant");
  }

  return (
    <>
      <ul
        aria-label="Ảnh phòng"
        className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto sm:grid sm:grid-cols-3 sm:overflow-visible"
      >
        {urls.map((url, i) => (
          <li
            key={url}
            className="aspect-[4/3] w-[88%] shrink-0 snap-start overflow-hidden rounded-lg bg-line only:w-full sm:w-auto sm:first:col-span-2 sm:first:row-span-2 sm:only:col-span-3"
          >
            <button type="button" onClick={() => open(i)} aria-label={`Phóng to ảnh ${i + 1}`} className="block size-full cursor-zoom-in focus-visible:-outline-offset-4">
              <Photo
                src={url} alt={`Ảnh ${i + 1} của phòng`} eager={i === 0} sizes={i === 0 ? "(min-width: 896px) 580px, (min-width: 640px) 66vw, 88vw" : "(min-width: 896px) 290px, (min-width: 640px) 33vw, 88vw"}
                className="size-full object-cover" />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog} aria-label="Ảnh phòng cỡ lớn"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") goTo(Math.max(current - 1, 0), "smooth");
          if (event.key === "ArrowRight") goTo(Math.min(current + 1, urls.length - 1), "smooth");
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black text-white [&_:focus-visible]:outline-white"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between p-3">
            <p aria-live="polite" className="px-2">{current + 1} / {urls.length}</p>
            <button type="button" onClick={() => dialog.current?.close()} className={navClass}>Đóng</button>
          </div>
          <ul
            ref={strip}
            onScroll={(event) => setCurrent(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
            className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto"
          >
            {urls.map((url, i) => (
              <li key={url} className="h-full w-full shrink-0 snap-center">
                <Photo src={url} alt={`Ảnh ${i + 1} của phòng`} sizes="100vw" className="size-full object-contain" />
              </li>
            ))}
          </ul>
          {urls.length > 1 && (
            <div className="flex justify-center gap-3 p-3">
              <LockableButton type="button" isLocked={current === 0} onClick={() => goTo(current - 1, "smooth")} className={navClass}>Ảnh trước</LockableButton>
              <LockableButton type="button" isLocked={current === urls.length - 1} onClick={() => goTo(current + 1, "smooth")} className={navClass}>Ảnh sau</LockableButton>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
