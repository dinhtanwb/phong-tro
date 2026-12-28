"use client";

import { useActionState } from "react";
import { FormError, SubmitButton } from "../../form-parts";
import { approveListingAction } from "./actions";

export function ApproveForm({ id, seen }: { id: string; seen: number }) {
  const [error, approve, isPending] = useActionState(() => approveListingAction(id, seen), "");
  return (
    <form action={approve} className="grid gap-2">
      {error && <FormError>{error}</FormError>}
      <SubmitButton isPending={isPending} pendingText="Đang duyệt…">Duyệt tin</SubmitButton>
    </form>
  );
}
