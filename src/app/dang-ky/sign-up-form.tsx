"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/core/accounts/sign-up";
import { SIGN_UP_ROLES, type SignUpRole } from "@/core/accounts/roles";
import { signUpAction, type SignUpState } from "./actions";

const roleTexts: Record<SignUpRole, { label: string; hint: string }> = {
  renter: { label: "Người thuê", hint: "Tôi đang tìm phòng" },
  landlord: { label: "Chủ trọ", hint: "Tôi có phòng cho thuê" },
};

const messages = {
  role: { invalid: "Bạn chọn người thuê hoặc chủ trọ." },
  fullName: { required: "Bạn chưa nhập họ tên.", too_long: `Họ tên dài tối đa ${MAX_NAME_LENGTH} ký tự.` },
  email: {
    required: "Bạn chưa nhập email.",
    invalid: "Email chưa đúng, ví dụ đúng: ten@gmail.com.",
    taken: "Email này đã có tài khoản. Bạn dùng email khác.",
  },
  password: {
    required: "Bạn chưa nhập mật khẩu.",
    too_short: `Mật khẩu cần ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`,
    too_long: `Mật khẩu dài tối đa ${MAX_PASSWORD_LENGTH} ký tự.`,
  },
};

const INITIAL: SignUpState = { attempt: 0, values: { role: "", fullName: "", email: "" }, errors: {} };

export function SignUpForm() {
  const [state, action, isPending] = useActionState(signUpAction, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  const { errors, values } = state;

  useEffect(() => {
    formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus();
  }, [state.attempt]);

  if (state.createdEmail) {
    return (
      <div role="status">
        <h1 className="text-2xl font-bold">Đã tạo tài khoản</h1>
        <p className="mt-2 break-words">Tài khoản của bạn dùng email <strong>{state.createdEmail}</strong>.</p>
        <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Tìm phòng</Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Đăng ký</h1>
      <p className="mt-2 text-muted">Bạn vẫn tìm và xem phòng được mà không cần tài khoản.</p>
      <form ref={formRef} action={action} noValidate className="mt-6 grid gap-5">
        <RoleField key={state.attempt} selected={values.role} error={errors.role && messages.role[errors.role]} />
        <Field
          label="Họ tên" name="ho_ten" autoComplete="name" defaultValue={values.fullName}
          error={errors.fullName && messages.fullName[errors.fullName]}
        />
        <Field
          label="Email" name="email" type="email" autoComplete="email" defaultValue={values.email}
          error={errors.email && messages.email[errors.email]}
        />
        <Field
          label="Mật khẩu" name="mat_khau" type="password" autoComplete="new-password" hint={`Ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`}
          error={errors.password && messages.password[errors.password]}
        />
        {state.failed && <p role="alert" className="font-medium text-red-700">Chưa tạo được tài khoản. Bạn thử lại sau ít phút.</p>}
        <button disabled={isPending} className="h-12 rounded-lg bg-brand px-5 font-semibold text-white disabled:opacity-60">
          {isPending ? "Đang tạo tài khoản…" : "Đăng ký"}
        </button>
      </form>
    </>
  );
}

/** Không chọn sẵn vai trò nào, để chủ trọ không vô tình đăng ký thành người thuê. */
function RoleField({ selected, error }: { selected: string; error?: string }) {
  return (
    <fieldset aria-describedby={error ? "vai_tro-ghi-chu" : undefined}>
      <legend className="text-sm font-medium">Bạn là</legend>
      <div className="mt-1 grid grid-cols-2 gap-3">
        {SIGN_UP_ROLES.map((role) => (
          <label
            key={role}
            className={`flex cursor-pointer items-start gap-2 rounded-lg border bg-white p-3 has-checked:border-brand has-checked:ring-1 has-checked:ring-brand ${error ? "border-red-700" : "border-line"}`}
          >
            <input
              type="radio" name="vai_tro" value={role} required defaultChecked={selected === role} data-invalid={error !== undefined}
              className="mt-0.5 size-5 shrink-0 accent-brand"
            />
            <span>
              <span className="block font-medium">{roleTexts[role].label}</span>
              <span className="block text-sm text-muted">{roleTexts[role].hint}</span>
            </span>
          </label>
        ))}
      </div>
      {error && <p id="vai_tro-ghi-chu" className="mt-1 text-sm font-medium text-red-700">{error}</p>}
    </fieldset>
  );
}

function Field({ label, name, hint, error, ...input }: {
  label: string; name: string; type?: string; autoComplete: string; defaultValue?: string; hint?: string; error?: string;
}) {
  const noteId = `${name}-ghi-chu`;
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium">{label}</label>
      <input
        {...input} id={name} name={name} required aria-invalid={error !== undefined} aria-describedby={note ? noteId : undefined}
        className={`mt-1 h-12 w-full rounded-lg border bg-white px-3 text-base text-ink ${error ? "border-red-700" : "border-line"}`}
      />
      {note && <p id={noteId} className={`mt-1 text-sm ${error ? "font-medium text-red-700" : "text-muted"}`}>{note}</p>}
    </div>
  );
}
