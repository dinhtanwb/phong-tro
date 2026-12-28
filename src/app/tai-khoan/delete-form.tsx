"use client";

import { useActionState } from "react";
import { Field } from "../field";
import { FormError, SubmitButton, useFocusInvalid } from "../form-parts";
import { deleteAccountAction, type DeleteState } from "./actions";

const INITIAL: DeleteState = { attempt: 0, errors: {} };

export function DeleteForm({ isLandlord }: { isLandlord: boolean }) {
  const [{ attempt, errors, failed }, action, isPending] = useActionState(deleteAccountAction, INITIAL);
  const ref = useFocusInvalid(attempt);
  return (
    <details>
      <summary className="min-h-12 cursor-pointer py-3 font-medium text-red-700">Tôi muốn xóa tài khoản</summary>
      <form ref={ref} action={action} noValidate className="mt-2 grid gap-5">
        <p>
          {isLandlord ? "Tài khoản và mọi tin bạn đã đăng sẽ bị xóa hẳn" : "Tài khoản của bạn sẽ bị xóa hẳn"}, không khôi phục được.
        </p>
        <Field
          label="Nhập mật khẩu để xác nhận" name="mat_khau_xoa" type="password" autoComplete="current-password"
          error={errors.password && (errors.password === "wrong" ? "Mật khẩu chưa đúng." : "Bạn chưa nhập mật khẩu.")}
        />
        {errors.lockedMinutes && <FormError>Bạn đã nhập sai quá nhiều lần. Thử lại sau {errors.lockedMinutes} phút.</FormError>}
        {failed && <FormError>Chưa xóa được tài khoản. Bạn thử lại sau ít phút.</FormError>}
        <SubmitButton isPending={isPending} pendingText="Đang xóa…" danger>Xóa tài khoản</SubmitButton>
      </form>
    </details>
  );
}
