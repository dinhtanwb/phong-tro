export function RejectionReason({ reason, title = "Lý do từ chối" }: { reason: string | null; title?: string }) {
  if (!reason) return null;
  return (
    <>
      <p className="mt-3 text-sm font-medium">{title}</p>
      <p className="whitespace-pre-line break-words">{reason}</p>
    </>
  );
}
