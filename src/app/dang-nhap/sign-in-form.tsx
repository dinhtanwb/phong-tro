"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { Field } from "../field";
import { signInAction, type SignInState } from "./actions";
import { LockableButton } from "../lockable-button";

const INITIAL: SignInState = { attempt: 0, email: "", errors: {} };

export function SignInForm({ returnPath }: { returnPath: string }) {
  const [state, action, isPending] = useActionState(signInAction, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  const { errors } = state;

  useEffect(() => {
    if (state.errors.form || state.errors.lockedMinutes || state.errors.lockReason !== undefined) formRef.current?.querySelector<HTMLInputElement>('[name="mat_khau"]')?.focus();
    else formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Đăng nhập</h1>
      <form ref={formRef} action={action} noValidate className="mt-6 grid gap-5">
        <input type="hidden" name="tiep" value={returnPath} />
        <Field
          label="Email" name="email" type="email" autoComplete="email" defaultValue={state.email}
          error={errors.email && "Bạn chưa nhập email."}
        />
        <Field
          label="Mật khẩu" name="mat_khau" type="password" autoComplete="current-password"
          error={errors.password && "Bạn chưa nhập mật khẩu."}
        />
        {errors.form && <p role="alert" className="font-medium text-red-700">Email hoặc mật khẩu chưa đúng.</p>}
        {errors.lockedMinutes && (
          <p role="alert" className="font-medium text-red-700">Email này đã nhập sai quá nhiều lần. Bạn thử lại sau {errors.lockedMinutes} phút.</p>
        )}
        {errors.lockReason !== undefined && (
          <div role="alert" className="rounded-lg border border-red-700 bg-white p-4">
            <p className="font-medium text-red-700">Tài khoản này đã bị khóa.</p>
            {errors.lockReason && <p className="mt-1 whitespace-pre-line break-words"><span className="font-medium">Lý do:</span> {errors.lockReason}</p>}
          </div>
        )}
        {state.busyMinutes && <p role="alert" className="font-medium text-red-700">Có quá nhiều yêu cầu từ mạng của bạn. Thử lại sau {state.busyMinutes} phút.</p>}
        {state.failed && <p role="alert" className="font-medium text-red-700">Chưa đăng nhập được. Bạn thử lại sau ít phút.</p>}
        <p><Link href="/quen-mat-khau" className="inline-flex min-h-12 items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Quên mật khẩu?</Link></p>
        <LockableButton isLocked={isPending} className="h-12 rounded-lg bg-brand px-5 font-semibold text-white aria-disabled:opacity-60">
          {isPending ? "Đang đăng nhập…" : "Đăng nhập"}
        </LockableButton>
      </form>
      <p className="mt-6">
        Chưa có tài khoản? <Link href="/dang-ky" className="inline-flex min-h-12 items-center font-semibold text-ink underline underline-offset-4 hover:text-brand">Đăng ký</Link>
      </p>
    </>
  );
}
