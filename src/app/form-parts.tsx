"use client";

import { useEffect, useRef } from "react";

/** Gắn vào form: sau mỗi lần gửi, đưa con trỏ tới ô sai đầu tiên. `attempt` phải đổi sau mỗi lần gửi. */
export function useFocusInvalid(attempt: number) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
  }, [attempt]);
  return ref;
}

export function SubmitButton({ isPending, pendingText, danger, children }: {
  isPending: boolean; pendingText: string; danger?: boolean; children: React.ReactNode;
}) {
  return (
    <button disabled={isPending} className={`h-12 rounded-lg px-5 font-semibold text-white disabled:opacity-60 ${danger ? "bg-red-700" : "bg-brand"}`}>
      {isPending ? pendingText : children}
    </button>
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="font-medium text-red-700">{children}</p>;
}

export function FormSuccess({ children }: { children: React.ReactNode }) {
  return <p role="status" className="font-medium text-brand">{children}</p>;
}
