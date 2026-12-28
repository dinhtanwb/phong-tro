export function RejectionReason({ reason }: { reason: string | null }) {
  if (!reason) return null;
  return (
    <>
      <p className="mt-3 text-sm font-medium">Lý do từ chối</p>
      <p className="whitespace-pre-line break-words">{reason}</p>
    </>
  );
}
