"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field } from "../field";
import { FormError, FormSuccess, SubmitButton, useFocusInvalid } from "../form-parts";
import { newPasswordErrors, newPasswordHint } from "../password-errors";
import { resetPasswordAction, type ResetState } from "./actions";

const INITIAL: ResetState = { attempt: 0 };

export function ResetForm({ code }: { code: string }) {
  const [{ attempt, result }, action, isPending] = useActionState(resetPasswordAction, INITIAL);
  const ref = useFocusInvalid(attempt);

  if (result?.status === "changed") {
    return (
      <div className="mt-4 grid justify-items-start gap-6">
        <FormSuccess>Đã đặt mật khẩu mới. Mọi thiết bị đã bị đăng xuất, bạn đăng nhập lại nhé.</FormSuccess>
        <Link href="/dang-nhap" className="inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Đăng nhập</Link>
      </div>
    );
  }
  if (result?.status === "invalid_code" || !code) {
    return (
      <div className="mt-4 grid gap-2">
        <FormError>Liên kết không đúng, đã dùng hoặc đã hết hạn.</FormError>
        <p><Link href="/quen-mat-khau" className="inline-flex min-h-12 items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Gửi liên kết mới</Link></p>
      </div>
    );
  }
  return (
    <form ref={ref} action={action} noValidate className="mt-6 grid gap-5">
      <input type="hidden" name="ma" value={code} />
      <Field
        label="Mật khẩu mới" name="mat_khau_moi" type="password" autoComplete="new-password" hint={newPasswordHint}
        error={result?.status === "invalid" ? newPasswordErrors[result.error] : undefined}
      />
      {result?.status === "failed" && <FormError>Chưa đặt được mật khẩu. Bạn thử lại sau ít phút.</FormError>}
      <SubmitButton isPending={isPending} pendingText="Đang lưu…">Đặt mật khẩu mới</SubmitButton>
    </form>
  );
}
