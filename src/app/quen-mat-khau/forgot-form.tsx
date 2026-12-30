"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field } from "../field";
import { FormError, SubmitButton, useFocusInvalid } from "../form-parts";
import { forgotPasswordAction, type ForgotState } from "./actions";

const INITIAL: ForgotState = { attempt: 0, email: "" };
const emailErrors = { required: "Bạn chưa nhập email.", invalid: "Email chưa đúng, ví dụ đúng: ten@gmail.com." };

export function ForgotForm() {
  const [{ attempt, email, error, limitedMinutes, busyMinutes, outcome }, action, isPending] = useActionState(forgotPasswordAction, INITIAL);
  const ref = useFocusInvalid(attempt);

  if (outcome === "accepted") {
    return (
      <div role="status" className="mt-4 grid gap-2">
        <p className="break-words">Nếu <strong>{email.trim()}</strong> có tài khoản, bạn sẽ nhận được thư đặt lại mật khẩu trong vài phút.</p>
        <p className="text-muted">Không thấy thư thì xem mục thư rác, hoặc kiểm tra lại email đã nhập.</p>
        <p><Link href="/dang-nhap" className="inline-flex min-h-12 items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Về trang đăng nhập</Link></p>
      </div>
    );
  }

  return (
    <form ref={ref} action={action} noValidate className="mt-6 grid gap-5">
      <Field
        label="Email" name="email" type="email" autoComplete="email" defaultValue={email}
        hint="Chúng tôi sẽ gửi liên kết đặt mật khẩu mới tới email này." error={error && emailErrors[error]}
      />
      {busyMinutes && <FormError>Có quá nhiều yêu cầu từ mạng của bạn. Thử lại sau {busyMinutes} phút.</FormError>}
      {limitedMinutes && <FormError>Email này đã được yêu cầu nhiều lần. Bạn thử lại sau {limitedMinutes} phút.</FormError>}
      {outcome === "failed" && <FormError>Chưa gửi được thư. Bạn thử lại sau ít phút.</FormError>}
      <SubmitButton isPending={isPending} pendingText="Đang gửi…">Gửi liên kết</SubmitButton>
    </form>
  );
}
