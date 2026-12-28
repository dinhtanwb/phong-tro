"use client";

import { useActionState } from "react";
import { MAX_NAME_LENGTH } from "@/core/accounts/sign-up";
import { Field } from "../field";
import { FormError, FormSuccess, SubmitButton, useFocusInvalid } from "../form-parts";
import { updateProfileAction, type ProfileState } from "./actions";

const nameErrors = { required: "Bạn chưa nhập họ tên.", too_long: `Họ tên dài tối đa ${MAX_NAME_LENGTH} ký tự.` };

export function ProfileForm({ fullName, phone, isLandlord }: { fullName: string; phone: string; isLandlord: boolean }) {
  const initial: ProfileState = { attempt: 0, values: { fullName, phone }, errors: {} };
  const [{ attempt, values, errors, outcome }, action, isPending] = useActionState(updateProfileAction, initial);
  const ref = useFocusInvalid(attempt);
  return (
    <form ref={ref} action={action} noValidate className="grid gap-5">
      <Field label="Họ tên" name="ho_ten" autoComplete="name" defaultValue={values.fullName} error={errors.fullName && nameErrors[errors.fullName]} />
      <Field
        label="Số điện thoại" name="dien_thoai" type="tel" autoComplete="tel" required={false} defaultValue={values.phone}
        hint={isLandlord ? "Người thuê gọi điện và nhắn Zalo cho bạn qua số này." : "Không bắt buộc."}
        error={errors.phone && "Số điện thoại chưa đúng, ví dụ đúng: 0901 234 567."}
      />
      {outcome === "saved" && <FormSuccess>Đã lưu.</FormSuccess>}
      {outcome === "failed" && <FormError>Chưa lưu được. Bạn thử lại sau ít phút.</FormError>}
      <SubmitButton isPending={isPending} pendingText="Đang lưu…">Lưu thay đổi</SubmitButton>
    </form>
  );
}
