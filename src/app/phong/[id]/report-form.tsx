"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { MAX_REPORT_DETAILS_LENGTH, REPORT_REASONS, type ReportResult } from "@/core/listings/reports";
import { FormError, SubmitButton } from "../../form-parts";
import { reportReasonLabels } from "../../labels";
import { PostingRulesLink } from "../../posting-rules-link";
import { reportListingAction } from "./report-actions";

const errorTexts: Record<Exclude<ReportResult, "sent" | "sign_in"> | "failed", string> = {
  reason_required: "Bạn chọn một lý do.",
  details_required: "Bạn viết rõ vấn đề của tin này.",
  own_listing: "Đây là tin của bạn nên không báo cáo được.",
  duplicate: "Bạn đã báo cáo tin này, người quản trị đang xem xét.",
  not_found: "Tin này không còn hiển thị.",
  too_many: "Bạn vừa gửi nhiều báo cáo. Bạn thử lại sau một giờ.",
  failed: "Chưa gửi được. Bạn thử lại sau ít phút.",
};

export function ReportForm({ id }: { id: string }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [result, send, isPending] = useActionState(() => reportListingAction(id, { reason, details }).catch(() => "failed" as const), null);

  if (result === "sent") {
    return <p role="status" className="mt-8 rounded-2xl bg-tint p-4 font-medium text-brand">Đã gửi báo cáo. Cảm ơn bạn, người quản trị sẽ xem xét. <Link href="/bao-cao-da-gui" className="underline">Xem báo cáo đã gửi</Link></p>;
  }
  return (
    <details className="mt-8 border-t border-line pt-3">
      <summary className="inline-flex min-h-12 cursor-pointer items-center font-semibold text-red-700 underline underline-offset-4">Báo cáo tin này</summary>
      {/* Không dùng `action`: React sẽ đưa form về ban đầu sau mỗi lần gửi, làm mất lý do đang chọn khi có lỗi. */}
      <form onSubmit={(event) => { event.preventDefault(); startTransition(send); }} className="grid max-w-md gap-3 pb-3">
        <fieldset>
          <legend className="text-sm font-medium">Tin này có vấn đề gì?</legend>
          {REPORT_REASONS.map((value) => (
            <label key={value} className="flex min-h-12 cursor-pointer items-center gap-3">
              <input type="radio" name="ly-do-bao-cao" value={value} checked={reason === value} onChange={() => setReason(value)} className="size-5 accent-brand" />
              {reportReasonLabels[value]}
            </label>
          ))}
        </fieldset>
        <div>
          <label htmlFor="mo-ta-bao-cao" className="text-sm font-medium">Mô tả thêm{reason === "other" ? "" : " (không bắt buộc)"}</label>
          <textarea
            id="mo-ta-bao-cao" rows={3} maxLength={MAX_REPORT_DETAILS_LENGTH} value={details} onChange={(event) => setDetails(event.target.value)} aria-describedby="mo-ta-bao-cao-ghi-chu"
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-3 text-base text-ink"
          />
          <p id="mo-ta-bao-cao-ghi-chu" className="mt-1 text-sm text-muted">Ví dụ: gọi hỏi thì giá cao hơn 1 triệu, hoặc bị đòi cọc trước khi xem phòng.</p>
        </div>
        {result === "sign_in" && (
          <p role="alert" className="font-medium">Bạn cần <Link href={`/dang-nhap?tiep=${encodeURIComponent(`/phong/${id}`)}`} className="font-semibold text-ink underline underline-offset-4 hover:text-brand">đăng nhập</Link> để gửi báo cáo.</p>
        )}
        {result && result !== "sign_in" && <FormError>{errorTexts[result]}</FormError>}
        <SubmitButton isPending={isPending} pendingText="Đang gửi…" danger>Gửi báo cáo</SubmitButton>
        <p className="text-sm text-muted">Chủ trọ không biết ai đã báo cáo.</p>
        <PostingRulesLink />
      </form>
    </details>
  );
}
