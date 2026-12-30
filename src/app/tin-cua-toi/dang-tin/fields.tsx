"use client";

import type { ReactNode } from "react";
import type { DraftErrorField } from "@/core/listings/draft-errors";
import { useErrorText } from "./error-texts";

type ControlProps = { id: string; name: string; className: string; "aria-describedby"?: string; "aria-invalid": boolean };
type ShellProps = { label: string; name: DraftErrorField; hint?: ReactNode; optional?: boolean };

/** Nhãn, ghi chú và kiểu dáng chung cho mọi loại ô trong form đăng tin. */
export function FieldShell({ label, name, hint, optional = false, children }: ShellProps & { children: (props: ControlProps) => ReactNode }) {
  const error = useErrorText(name);
  const note = error ?? hint;
  const noteId = `${name}-ghi-chu`;
  return (
    <div className="min-w-0">
      <label htmlFor={name} className="text-sm font-medium">{label}{optional && <span className="font-normal text-muted"> (không bắt buộc)</span>}</label>
      {children({
        id: name, name, "aria-describedby": note ? noteId : undefined, "aria-invalid": error !== undefined,
        className: `mt-1 min-h-12 w-full rounded-lg border bg-white px-3 text-base text-ink ${error ? "border-red-700" : "border-line"}`,
      })}
      {note && <p id={noteId} className={`mt-1 text-sm ${error ? "font-medium text-red-700" : "text-muted"}`}>{note}</p>}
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

/** `id` để thanh tiến độ đầu trang nhảy tới được. */
export function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-8 first-of-type:border-t-0 first-of-type:pt-0 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-x-10">
      <h2 id={id} tabIndex={id ? -1 : undefined} className="text-xl font-bold tracking-tight">{title}</h2>
      <div className="mt-5 grid min-w-0 gap-5 lg:mt-0">{children}</div>
    </section>
  );
}
