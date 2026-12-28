export function Field({ label, name, hint, error, required = true, ...input }: {
  label: string; name: string; type?: string; autoComplete: string; defaultValue?: string; hint?: string; error?: string; required?: boolean;
}) {
  const noteId = `${name}-ghi-chu`;
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium">{label}</label>
      <input
        {...input} id={name} name={name} required={required} aria-invalid={error !== undefined} aria-describedby={note ? noteId : undefined}
        className={`mt-1 h-12 w-full rounded-lg border bg-white px-3 text-base text-ink ${error ? "border-red-700" : "border-line"}`}
      />
      {note && <p id={noteId} className={`mt-1 text-sm ${error ? "font-medium text-red-700" : "text-muted"}`}>{note}</p>}
    </div>
  );
}
