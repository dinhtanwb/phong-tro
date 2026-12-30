"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const Light = dynamic(() => import("./ui-hub-footer-effects").then((m) => m.FooterBg), { ssr: false });
const Word = dynamic(() => import("./ui-hub-footer-effects").then((m) => m.Wordmark), { ssr: false });

/** Hiệu ứng khá nặng mà chỉ để trang trí, nên chờ người xem cuộn gần tới chân trang mới tải. */
export function LazyFooterEffect({ wordmark }: { wordmark?: string }) {
  const spot = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!spot.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: "400px" });
    observer.observe(spot.current);
    return () => observer.disconnect();
  }, []);
  if (!near) return <span ref={spot} className="absolute inset-0" />;
  return wordmark ? <Word text={wordmark} /> : <Light />;
}
