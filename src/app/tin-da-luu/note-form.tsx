"use client";

import { useActionState, useId, useState } from "react";
import { MAX_NOTE_LENGTH } from "@/core/listings/favorites";
import { FormError, SubmitButton } from "../form-parts";
import { saveNoteAction } from "./actions";

const linkStyle = "min-h-12 cursor-pointer font-medium text-brand hover:underline";

/** Ghi chú chỉ người lưu thấy. */
export function NoteForm({ id, title, note }: { id: string; title: string; note: string }) {
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(note);
  const fieldId = useId();
  const [error, save, isPending] = useActionState(async () => {
    const message = await saveNoteAction(id, text);
    if (!message) setIsEditing(false);
    return message;
  }, "");

  if (!isEditing) {
    return (
      <div>
        {note && <p className="whitespace-pre-line break-words rounded-lg border border-line bg-white p-3 text-sm"><span className="font-semibold">Ghi chú của bạn:</span> {note}</p>}
        <button type="button" onClick={() => { setText(note); setIsEditing(true); }} aria-label={`${note ? "Sửa" : "Thêm"} ghi chú ${title}`} className={linkStyle}>{note ? "Sửa ghi chú" : "Thêm ghi chú"}</button>
      </div>
    );
  }
  return (
    <form action={save} className="grid gap-2 pb-2">
      <label htmlFor={fieldId} className="text-sm font-medium">Ghi chú, chỉ mình bạn thấy</label>
      <textarea
        id={fieldId} autoFocus rows={3} maxLength={MAX_NOTE_LENGTH} value={text} onChange={(event) => setText(event.target.value)}
        className="w-full rounded-lg border border-line bg-white px-3 py-3 text-base text-ink"
      />
      {error && <FormError>{error}</FormError>}
      <div className="flex gap-4">
        <SubmitButton isPending={isPending} pendingText="Đang lưu…">Lưu ghi chú</SubmitButton>
        <button type="button" onClick={() => setIsEditing(false)} className={linkStyle}>Thôi</button>
      </div>
    </form>
  );
}
