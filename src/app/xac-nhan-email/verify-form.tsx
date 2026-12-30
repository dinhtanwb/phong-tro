"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormError, FormSuccess, SubmitButton } from "../form-parts";
import { verifyEmailAction } from "./actions";

/** Phải bấm nút mới xác nhận: nhiều hộp thư tự mở liên kết để quét, nếu xác nhận ngay thì mã bị dùng mất. */
export function VerifyForm({ code }: { code: string }) {
  const [state, action, isPending] = useActionState(verifyEmailAction, "idle");
  if (state === "verified") {
    return (
      <div className="mt-4 grid justify-items-start gap-6">
        <FormSuccess>Email của bạn đã được xác nhận.</FormSuccess>
        <Link href="/" className="inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Tìm phòng</Link>
      </div>
    );
  }
  if (state === "invalid" || !code) {
    return (
      <div className="mt-4 grid gap-2">
        <FormError>Liên kết không đúng, đã dùng hoặc đã hết hạn.</FormError>
        <p>Vào <Link href="/tai-khoan" className="font-semibold text-ink underline underline-offset-4 hover:text-brand">trang Tài khoản</Link> để gửi lại, rồi mở liên kết trong thư mới nhất.</p>
      </div>
    );
  }
  return (
    <form action={action} className="mt-4 grid gap-5">
      <input type="hidden" name="ma" value={code} />
      <p>Bấm nút dưới đây để xác nhận email này là của bạn.</p>
      {state === "failed" && <FormError>Chưa xác nhận được. Bạn thử lại sau ít phút.</FormError>}
      <SubmitButton isPending={isPending} pendingText="Đang xác nhận…">Xác nhận email</SubmitButton>
    </form>
  );
}
