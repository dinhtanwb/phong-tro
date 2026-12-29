"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { REPORT_REASONS, type ReportResult } from "@/core/listings/reports";
import { FormError, SubmitButton } from "../../form-parts";
import { reportReasonLabels } from "../../labels";
import { reportListingAction } from "./report-actions";

const errorTexts: Record<Exclude<ReportResult, "sent" | "sign_in"> | "failed", string> = {
  reason_required: "Bạn chọn một lý do.",
  own_listing: "Đây là tin của bạn nên không báo cáo được.",
  not_found: "Tin này không còn hiển thị.",
  too_many: "Bạn vừa gửi nhiều báo cáo. Bạn thử lại sau một giờ.",
  failed: "Chưa gửi được. Bạn thử lại sau ít phút.",
};

export function ReportForm({ id }: { id: string }) {
  const [reason, setReason] = useState("");
  const [result, send, isPending] = useActionState(() => reportListingAction(id, { reason }).catch(() => "failed" as const), null);

  if (result === "sent") {
    return <p role="status" className="mt-8 rounded-lg border border-brand bg-white p-4 font-medium text-brand">Đã gửi báo cáo. Cảm ơn bạn, người quản trị sẽ xem xét.</p>;
  }
  return (
    <details className="mt-8 border-t border-line pt-3">
      <summary className="inline-flex min-h-12 cursor-pointer items-center font-semibold text-red-700 underline">Báo cáo tin này</summary>
      <form action={send} className="grid max-w-md gap-3 pb-3">
        <fieldset>
          <legend className="text-sm font-medium">Tin này có vấn đề gì?</legend>
          {REPORT_REASONS.map((value) => (
            <label key={value} className="flex min-h-12 cursor-pointer items-center gap-3">
              <input type="radio" name="ly-do-bao-cao" value={value} checked={reason === value} onChange={() => setReason(value)} className="size-5 accent-brand" />
              {reportReasonLabels[value]}
            </label>
          ))}
        </fieldset>
        {result === "sign_in" && (
          <p role="alert" className="font-medium">Bạn cần <Link href={`/dang-nhap?tiep=${encodeURIComponent(`/phong/${id}`)}`} className="text-brand underline">đăng nhập</Link> để gửi báo cáo.</p>
        )}
        {result && result !== "sign_in" && <FormError>{errorTexts[result]}</FormError>}
        <SubmitButton isPending={isPending} pendingText="Đang gửi…" danger>Gửi báo cáo</SubmitButton>
        <p className="text-sm text-muted">Chủ trọ không biết ai đã báo cáo.</p>
      </form>
    </details>
  );
}
