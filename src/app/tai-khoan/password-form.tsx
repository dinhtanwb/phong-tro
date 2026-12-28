"use client";

import { useActionState } from "react";
import { Field } from "../field";
import { FormError, FormSuccess, SubmitButton, useFocusInvalid } from "../form-parts";
import { newPasswordErrors, newPasswordHint } from "../password-errors";
import { changePasswordAction, type PasswordState } from "./actions";

const INITIAL: PasswordState = { attempt: 0, errors: {} };

export function PasswordForm() {
  const [{ attempt, errors, outcome }, action, isPending] = useActionState(changePasswordAction, INITIAL);
  const ref = useFocusInvalid(attempt);
  return (
    <form ref={ref} action={action} noValidate className="grid gap-5">
      <Field
        label="Mật khẩu đang dùng" name="mat_khau_cu" type="password" autoComplete="current-password"
        error={errors.current && (errors.current === "wrong" ? "Mật khẩu chưa đúng." : "Bạn chưa nhập mật khẩu đang dùng.")}
      />
      <Field
        label="Mật khẩu mới" name="mat_khau_moi" type="password" autoComplete="new-password" hint={newPasswordHint}
        error={errors.next && newPasswordErrors[errors.next]}
      />
      {errors.lockedMinutes && <FormError>Bạn đã nhập sai quá nhiều lần. Thử lại sau {errors.lockedMinutes} phút.</FormError>}
      {outcome === "changed" && <FormSuccess>Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.</FormSuccess>}
      {outcome === "failed" && <FormError>Chưa đổi được mật khẩu. Bạn thử lại sau ít phút.</FormError>}
      <SubmitButton isPending={isPending} pendingText="Đang đổi mật khẩu…">Đổi mật khẩu</SubmitButton>
    </form>
  );
}
