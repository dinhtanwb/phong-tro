"use client";

import type { ReactNode } from "react";
import type { DraftTextField } from "@/core/listings/draft";

type ControlProps = { id: string; name: string; className: string; "aria-describedby"?: string };
type ShellProps = { label: string; name: DraftTextField; hint?: ReactNode };

/** Nhãn, ghi chú và kiểu dáng chung cho mọi loại ô trong form đăng tin. */
export function FieldShell({ label, name, hint, children }: ShellProps & { children: (props: ControlProps) => ReactNode }) {
  const noteId = `${name}-ghi-chu`;
  return (
    <div className="min-w-0">
      <label htmlFor={name} className="text-sm font-medium">{label}</label>
      {children({
        id: name, name, "aria-describedby": hint ? noteId : undefined,
        className: "mt-1 min-h-12 w-full rounded-lg border border-line bg-white px-3 text-base text-ink",
      })}
      {hint && <p id={noteId} className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function TextField({ defaultValue, inputMode, maxLength, list, placeholder, ...shell }: ShellProps & {
  defaultValue: string; inputMode?: "numeric"; maxLength?: number; list?: string; placeholder?: string;
}) {
  return (
    <FieldShell {...shell}>
      {(props) => <input {...props} type="text" autoComplete="off" {...{ defaultValue, inputMode, maxLength, list, placeholder }} />}
    </FieldShell>
  );
}

export function TextAreaField({ defaultValue, maxLength, rows, ...shell }: ShellProps & { defaultValue: string; maxLength: number; rows: number }) {
  return (
    <FieldShell {...shell}>
      {({ className, ...props }) => <textarea {...props} className={`${className} py-3`} {...{ defaultValue, maxLength, rows }} />}
    </FieldShell>
  );
}

export function SelectField({ defaultValue, onChange, children, ...shell }: ShellProps & {
  defaultValue: string; onChange?: (value: string) => void; children: ReactNode;
}) {
  return (
    <FieldShell {...shell}>
      {(props) => <select {...props} defaultValue={defaultValue} onChange={(event) => onChange?.(event.target.value)}>{children}</select>}
    </FieldShell>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-5 border-t border-line pt-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}
